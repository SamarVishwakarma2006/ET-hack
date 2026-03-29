"""
Decision Agent — calls OpenAI to generate human-readable explanations
and recommended actions for each anomaly.
Falls back to rich templates when no API key is set.
"""
import os
import hashlib
import logging
from typing import List, Optional

from app.db.models import Anomaly

logger = logging.getLogger(__name__)

# ── In-memory LLM cache to avoid duplicate API calls ──────────────────────
_llm_cache: dict[str, tuple[str, List[str]]] = {}

# ── Template fallback ─────────────────────────────────────────────────────
_EXPLANATION_TEMPLATES = {
    "duplicate_payment": (
        "Our AI detected a duplicate payment of ₹{amount:,.0f} to {vendor}. "
        "Identical invoice numbers were processed twice, indicating a billing system error "
        "or manual re-submission. Immediate recovery is recommended.",
        ["Request full refund from vendor", "Block future duplicate transactions", "Audit payment workflow"],
    ),
    "unused_subscription": (
        "A SaaS subscription to {vendor} worth ₹{amount:,.0f} has been flagged as potentially unused. "
        "Usage telemetry suggests zero active users in the last 30 days. "
        "Cancelling or downgrading could yield immediate cost savings.",
        ["Cancel subscription", "Downgrade to free tier", "Audit active user list", "Renegotiate pricing"],
    ),
    "idle_cloud_resource": (
        "Cloud resource charges from {vendor} (₹{amount:,.0f}/month) show consistently low CPU and network utilisation. "
        "Rightsizing or switching to reserved instances could reduce this cost by up to 60%.",
        ["Rightsize compute instances", "Switch to reserved pricing", "Enable auto-scaling", "Set budget alerts"],
    ),
    "sla_breach": (
        "A charge of ₹{amount:,.0f} from {vendor} significantly exceeds the contracted SLA cost ceiling. "
        "This may indicate unauthorised scope expansion or a billing error that requires immediate vendor review.",
        ["Request itemised invoice breakdown", "Escalate to procurement team", "File SLA dispute", "Freeze future payments pending review"],
    ),
    "fraud_detected": (
        "Our fraud detection model flagged a transaction of ₹{amount:,.0f} from {vendor} with high confidence. "
        "Unusual patterns — including amount magnitude, timing, and vendor history — triggered the alert.",
        ["Block payment immediately", "Alert finance team", "Initiate vendor verification", "File fraud report"],
    ),
    "churn_risk": (
        "Subscription churn risk detected for {vendor} (₹{amount:,.0f}). "
        "Usage patterns suggest this service may no longer provide business value.",
        ["Review service utilisation", "Negotiate better terms", "Consider cancellation", "Survey team members"],
    ),
    "cloud_anomaly": (
        "Anomalous cloud spending detected at {vendor} (₹{amount:,.0f}). "
        "Cost spike is {confidence_pct}% above normal baseline — likely caused by runaway processes or misconfigured auto-scaling.",
        ["Investigate runaway workloads", "Set spending caps", "Enable cost anomaly alerts", "Review autoscaling policies"],
    ),
    "vendor_anomaly": (
        "Vendor behaviour anomaly detected for {vendor} (₹{amount:,.0f}). "
        "Our model identified pricing or billing patterns inconsistent with historical records.",
        ["Request contract review", "Compare with peer vendors", "Escalate to procurement", "Initiate renegotiation"],
    ),
}


def _template_explanation(anomaly: Anomaly) -> tuple[str, List[str]]:
    template_data = _EXPLANATION_TEMPLATES.get(
        anomaly.type,
        (
            "Anomaly detected for {vendor} (₹{amount:,.0f}) — type: {type}. Manual review recommended.",
            ["Flag for manual review", "Audit transaction records"],
        ),
    )
    explanation_tpl, actions = template_data
    explanation = explanation_tpl.format(
        vendor=anomaly.vendor,
        amount=anomaly.affected_amount_inr,
        type=anomaly.type.replace("_", " ").title(),
        confidence_pct=int(anomaly.confidence * 100),
    )
    return explanation, actions


def _call_openai(anomaly: Anomaly) -> Optional[tuple[str, List[str]]]:
    """Call OpenAI API if key is available. Returns (explanation, actions) or None."""
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key or api_key.startswith("sk-your"):
        return None

    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)

        prompt = (
            f"You are an enterprise finance AI assistant.\n\n"
            f"Anomaly Detected:\n"
            f"- Type: {anomaly.type.replace('_', ' ').upper()}\n"
            f"- Vendor: {anomaly.vendor}\n"
            f"- Amount: ₹{anomaly.affected_amount_inr:,.2f}\n"
            f"- Severity: {anomaly.severity}\n"
            f"- Confidence: {anomaly.confidence * 100:.0f}%\n\n"
            f"Provide:\n"
            f"1. A 2-3 sentence professional explanation including root cause and business impact.\n"
            f"2. A JSON list of exactly 3 recommended action strings.\n\n"
            f"Format:\n"
            f"EXPLANATION: <your explanation>\n"
            f"ACTIONS: [\"action1\", \"action2\", \"action3\"]"
        )

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
            temperature=0.4,
        )
        content = response.choices[0].message.content.strip()

        # Parse response
        explanation = ""
        actions = []
        for line in content.split("\n"):
            if line.startswith("EXPLANATION:"):
                explanation = line.replace("EXPLANATION:", "").strip()
            elif line.startswith("ACTIONS:"):
                import json
                try:
                    actions = json.loads(line.replace("ACTIONS:", "").strip())
                except Exception:
                    actions = []

        return explanation or None, actions or []

    except Exception as exc:
        logger.warning(f"[DecisionAgent] OpenAI call failed: {exc}")
        return None


def enrich_anomaly(anomaly: Anomaly) -> Anomaly:
    """Add LLM explanation and recommended actions to an anomaly in-place."""

    cache_key = hashlib.md5(
        f"{anomaly.type}{anomaly.vendor}{anomaly.affected_amount_inr}".encode()
    ).hexdigest()

    if cache_key in _llm_cache:
        explanation, actions = _llm_cache[cache_key]
        logger.debug(f"[DecisionAgent] Cache hit for {anomaly.vendor}")
    else:
        result = _call_openai(anomaly)
        if result and result[0]:
            explanation, actions = result
            logger.info(f"[DecisionAgent] ✅ OpenAI explanation for {anomaly.vendor}")
        else:
            explanation, actions = _template_explanation(anomaly)
            logger.info(f"[DecisionAgent] 📋 Template explanation for {anomaly.vendor} ({anomaly.type})")
        _llm_cache[cache_key] = (explanation, actions)

    anomaly.llm_explanation = explanation
    anomaly.recommended_actions = actions
    return anomaly


def enrich_all(anomalies: List[Anomaly], db) -> List[Anomaly]:
    """Enrich all anomalies with explanations and persist to DB."""
    enriched = []
    for anomaly in anomalies:
        enriched.append(enrich_anomaly(anomaly))

    try:
        db.commit()
        logger.info(f"[DecisionAgent] ✅ Enriched {len(enriched)} anomalies.")
    except Exception as e:
        db.rollback()
        logger.error(f"[DecisionAgent] DB commit failed: {e}")

    return enriched
