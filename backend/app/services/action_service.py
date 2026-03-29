"""
Action Service — approve/reject action logic and savings calculation.
"""
import logging
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.db.models import ActionLog, Anomaly

logger = logging.getLogger(__name__)


def approve_action(action_id: str, db: Session) -> ActionLog | None:
    action = db.query(ActionLog).filter(ActionLog.id == action_id).first()
    if not action:
        return None
    action.status = "executed"
    action.executed_at = datetime.now(timezone.utc)
    # Update parent anomaly status
    anomaly = db.query(Anomaly).filter(Anomaly.anomaly_id == action.anomaly_id).first()
    if anomaly:
        anomaly.status = "actioned"
    db.commit()
    logger.info(f"[ActionService] ✅ Approved & executed action {action_id}")
    return action


def reject_action(action_id: str, db: Session) -> ActionLog | None:
    action = db.query(ActionLog).filter(ActionLog.id == action_id).first()
    if not action:
        return None
    action.status = "rejected"
    anomaly = db.query(Anomaly).filter(Anomaly.anomaly_id == action.anomaly_id).first()
    if anomaly:
        anomaly.status = "rejected"
    db.commit()
    logger.info(f"[ActionService] ❌ Rejected action {action_id}")
    return action


def get_total_savings(db: Session) -> float:
    """Sum savings_inr for all executed actions."""
    actions = db.query(ActionLog).filter(ActionLog.status == "executed").all()
    return sum(a.savings_inr for a in actions)
