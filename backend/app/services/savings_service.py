"""
Savings Service — calculates projected annual savings for each anomaly type.

Formula logic:
  duplicate_payment   → full amount recovered (100%)
  unused_subscription → annual value (monthly * 12)
  idle_cloud_resource → 6-month savings (rightsizing ~50% + stop paying)
  cloud_anomaly       → 3-month savings (typically ongoing waste)
  sla_breach          → disputed amount (recoverable 100%)
  fraud_detected      → full amount blocked (100%)
  churn_risk          → annual spend avoided
  vendor_anomaly      → 20% overpayment recovery
"""
import logging

logger = logging.getLogger(__name__)

# Per-type savings multipliers
_SAVINGS_RULES = {
    "duplicate_payment":   lambda amt: amt,           # Recover 100% — direct refund
    "unused_subscription": lambda amt: amt * 12,      # Annual value being wasted
    "idle_cloud_resource": lambda amt: amt * 6,       # 6 months of idle spend
    "cloud_anomaly":       lambda amt: amt * 3,       # 3 months of anomalous billing
    "sla_breach":          lambda amt: amt,           # Full disputed amount
    "fraud_detected":      lambda amt: amt,           # Full fraudulent amount
    "churn_risk":          lambda amt: amt * 12,      # Annual subscription spend
    "vendor_anomaly":      lambda amt: amt * 0.20,    # 20% overcharge recovery
}


def calculate_savings(anomaly_type: str, amount: float) -> float:
    """
    Return the projected savings (₹) for a given anomaly type and transaction amount.
    Falls back to the raw amount if the type is unknown.
    """
    if amount is None or amount <= 0:
        logger.warning(f"[SavingsService] Zero/null amount for type={anomaly_type}")
        return 0.0

    rule = _SAVINGS_RULES.get(anomaly_type, lambda amt: amt)
    savings = round(rule(amount), 2)
    logger.info(f"[SavingsService] {anomaly_type}: ₹{amount:,.0f} → projected savings ₹{savings:,.0f}")
    return savings
