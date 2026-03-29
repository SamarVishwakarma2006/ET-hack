"""
Action Agent — executes or simulates cost-saving actions
and logs everything to the action_logs table.
"""
import logging
import uuid
from datetime import datetime, timezone
from typing import List

from sqlalchemy.orm import Session

from app.db.models import Anomaly, ActionLog
from app.services.savings_service import calculate_savings

logger = logging.getLogger(__name__)

# ── Action type → auto vs manual ──────────────────────────────────────────
AUTO_ACTIONS = {"send_alert", "escalate"}           # executed immediately
APPROVAL_ACTIONS = {"cancel_subscription", "block_payment", "rightsize_resources"}


def _action_for_anomaly(anomaly_type: str) -> str:
    """Map anomaly type to the most appropriate action."""
    mapping = {
        "duplicate_payment":    "block_payment",
        "unused_subscription":  "cancel_subscription",
        "churn_risk":           "cancel_subscription",
        "idle_cloud_resource":  "rightsize_resources",
        "cloud_anomaly":        "send_alert",
        "sla_breach":           "escalate",
        "fraud_detected":       "block_payment",
        "vendor_anomaly":       "escalate",
    }
    return mapping.get(anomaly_type, "send_alert")


def _simulate_action(action_type: str, vendor: str, amount: float) -> str:
    """Return a human-readable simulation message for the action."""
    messages = {
        "block_payment":       f"🚫 Payment to {vendor} (₹{amount:,.0f}) has been blocked and flagged for review.",
        "cancel_subscription": f"❌ Subscription to {vendor} (₹{amount:,.0f}/yr) scheduled for cancellation.",
        "send_alert":          f"📧 Alert sent to finance team regarding {vendor} charge of ₹{amount:,.0f}.",
        "escalate":            f"🚨 Issue with {vendor} (₹{amount:,.0f}) escalated to Procurement & Legal.",
        "rightsize_resources": f"🔧 Rightsizing workflow triggered for {vendor} cloud resources (₹{amount:,.0f}/mo).",
    }
    return messages.get(action_type, f"Action '{action_type}' executed for {vendor}.")


def _mock_notification(action_type: str, vendor: str, amount: float):
    """Simulate sending a Slack / email alert (logs only in demo)."""
    msg = _simulate_action(action_type, vendor, amount)
    logger.info(f"[ActionAgent] 📣 Mock Notification → {msg}")


def create_action(anomaly: Anomaly, db: Session, scan_id: str) -> ActionLog | None:
    """
    Decide on the right action for an anomaly, create an ActionLog entry,
    and auto-execute low-risk actions immediately.
    """
    action_type = _action_for_anomaly(anomaly.type)
    is_auto = action_type in AUTO_ACTIONS
    status = "executed" if is_auto else "pending"

    # Use savings already computed on the anomaly; fallback to live calculation
    savings = anomaly.savings_inr or calculate_savings(anomaly.type, anomaly.affected_amount_inr)

    action = ActionLog(
        id=str(uuid.uuid4()),
        anomaly_id=anomaly.anomaly_id,
        action_type=action_type,
        action_source="auto" if is_auto else "manual",
        status=status,
        savings_inr=round(savings, 2),
        vendor=anomaly.vendor,
        details=_simulate_action(action_type, anomaly.vendor, anomaly.affected_amount_inr),
        executed_at=datetime.now(timezone.utc) if is_auto else None,
        scan_id=scan_id,
    )
    db.add(action)

    if is_auto:
        _mock_notification(action_type, anomaly.vendor, anomaly.affected_amount_inr)

    logger.info(
        f"[ActionAgent] {'✅ Auto' if is_auto else '⏳ Queued'}: {action_type} for {anomaly.vendor} "
        f"— exposure ₹{anomaly.affected_amount_inr:,.0f} | savings ₹{savings:,.0f}"
    )
    return action


def run_actions(anomalies: List[Anomaly], db: Session, scan_id: str) -> List[ActionLog]:
    """Create action entries for all anomalies, then commit to DB."""
    action_logs = []
    for anomaly in anomalies:
        action = create_action(anomaly, db, scan_id)
        if action:
            action_logs.append(action)

    try:
        db.commit()
        logger.info(f"[ActionAgent] ✅ {len(action_logs)} actions logged.")
    except Exception as e:
        db.rollback()
        logger.error(f"[ActionAgent] DB commit failed: {e}")
        return []

    return action_logs


def execute_action(action_id: str, db: Session) -> ActionLog | None:
    """Manually execute a previously pending action (called from approve endpoint)."""
    action = db.query(ActionLog).filter(ActionLog.id == action_id).first()
    if not action:
        return None
    action.status = "executed"
    action.executed_at = datetime.now(timezone.utc)
    _mock_notification(action.action_type, action.vendor, action.savings_inr)
    db.commit()
    logger.info(f"[ActionAgent] ✅ Executed action {action_id} for {action.vendor}")
    return action
