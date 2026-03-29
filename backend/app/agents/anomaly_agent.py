"""
Anomaly Detection Agent.

Each pre-trained model is called SEPARATELY with its exact feature schema:

  fraud_model.pkl        → 23 invoice/supplier features  → XGBClassifier  → fraud_detected
  churn_model.pkl        → 10 subscription features       → LightGBM       → churn_risk
  gcp_anomaly_model.pkl  → 22 cloud metrics               → IsolationForest → cloud_anomaly
  vendor_xgb_model.pkl   → 23 vendor metrics (via preprocessor) → XGBClassifier → vendor_anomaly
  vendor_preprocessor.pkl → ColumnTransformer for vendor_xgb_model
  anomaly_pipeline.pkl   → Custom pipeline (requires __main__.preprocess) — bypassed if load fails

Rule-based detectors run independently and complement the ML models.
"""
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any

from sqlalchemy.orm import Session

from app.db.models import Transaction, Anomaly
from app.models.load_models import Models
from app.services.detection_service import (
    build_fraud_features,
    build_churn_features,
    build_gcp_features,
    build_vendor_features,
    safe_predict_proba,
    safe_predict_isolation,
)
from app.services.savings_service import calculate_savings
import pandas as pd


logger = logging.getLogger(__name__)

ML_THRESHOLD = 0.85   # min probability to flag an ML anomaly
SAAS_CATS = ["saas", "subscription", "license", "software", "plan"]
CLOUD_CATS = ["cloud", "aws", "gcp", "azure", "compute", "storage"]


def _severity(confidence: float) -> str:
    if confidence >= 0.80:
        return "HIGH"
    if confidence >= 0.55:
        return "MEDIUM"
    return "LOW"


def _make_anomaly(type_, vendor, amount, confidence, evidence, scan_id) -> Anomaly:
    amount = round(float(amount or 0), 2)
    savings = calculate_savings(type_, amount)
    a = Anomaly(
        anomaly_id=str(uuid.uuid4()),
        type=type_,
        severity=_severity(confidence),
        confidence=round(confidence, 3),
        affected_amount_inr=amount,
        savings_inr=savings,
        vendor=vendor,
        detected_at=datetime.now(timezone.utc),
        evidence_records=evidence,
        recommended_actions=[],
        status="open",
        scan_id=scan_id,
    )
    logger.debug(f"[AnomalyAgent] ➕ {type_} | {vendor} | amt=₹{amount:,.0f} | savings=₹{savings:,.0f}")
    return a


# ── Rule-Based Detectors ──────────────────────────────────────────────────

def _rule_duplicates(transactions, scan_id):
    anomalies, seen = [], {}
    for t in transactions:
        key = (t["vendor"].lower(), round(float(t["amount"]), 2))
        if key in seen:
            anomalies.append(_make_anomaly(
                "duplicate_payment", t["vendor"], float(t["amount"]), 0.93,
                [seen[key], t], scan_id,
            ))
            logger.info(f"[AnomalyAgent] 🔁 Duplicate: {t['vendor']} ₹{t['amount']}")
        else:
            seen[key] = t
    return anomalies


def _rule_unused_subscriptions(transactions, scan_id):
    anomalies = []
    for t in transactions:
        cat = str(t.get("category", "")).lower()
        if any(k in cat for k in SAAS_CATS) and float(t.get("amount", 0)) > 5000:
            anomalies.append(_make_anomaly(
                "unused_subscription", t["vendor"], float(t["amount"]), 0.72, [t], scan_id,
            ))
            logger.info(f"[AnomalyAgent] 📦 Unused sub: {t['vendor']}")
    return anomalies


def _rule_idle_cloud(transactions, scan_id):
    anomalies = []
    for t in transactions:
        cat = str(t.get("category", "")).lower()
        vendor = str(t.get("vendor", "")).lower()
        if (any(k in cat for k in CLOUD_CATS) or any(k in vendor for k in ["aws", "gcp", "azure"])):
            if float(t.get("amount", 0)) > 10000:
                anomalies.append(_make_anomaly(
                    "idle_cloud_resource", t["vendor"], float(t["amount"]), 0.68, [t], scan_id,
                ))
    return anomalies


def _rule_sla_breach(transactions, scan_id):
    if not transactions:
        return []
    amounts = [float(t.get("amount", 0)) for t in transactions]
    mean_amt = sum(amounts) / len(amounts)
    anomalies = []
    for t in transactions:
        amt = float(t.get("amount", 0))
        if amt > mean_amt * 2.5 and amt > 50000:
            anomalies.append(_make_anomaly(
                "sla_breach", t["vendor"], amt, 0.65, [t], scan_id,
            ))
    return anomalies


# ── ML Detectors (each model runs separately) ─────────────────────────────

def _ml_fraud(transactions: List[Dict], all_transactions: List[Dict], scan_id: str) -> List[Anomaly]:
    """fraud_model.pkl — 23 invoice/supplier features → XGBClassifier."""
    if Models.fraud_model is None:
        return []

    anomalies = []
    try:
        features = build_fraud_features(transactions, all_transactions)
        for i, t in enumerate(transactions):
            prob = safe_predict_proba(Models.fraud_model, features, i)
            if prob >= ML_THRESHOLD:
                anomalies.append(_make_anomaly(
                    "fraud_detected", t["vendor"], float(t["amount"]), prob, [t], scan_id,
                ))
                logger.info(f"[fraud_model] 🚨 {t['vendor']} prob={prob:.2f}")
    except Exception as e:
        logger.error(f"[fraud_model] Error: {e}")
    return anomalies


def _ml_churn(transactions: List[Dict], scan_id: str) -> List[Anomaly]:
    """churn_model.pkl — 10 subscription features → LightGBM."""
    if Models.churn_model is None:
        return []

    anomalies = []
    try:
        features = build_churn_features(transactions)
        for i, t in enumerate(transactions):
            prob = safe_predict_proba(Models.churn_model, features, i)
            if prob >= ML_THRESHOLD:
                anomalies.append(_make_anomaly(
                    "churn_risk", t["vendor"], float(t["amount"]), prob, [t], scan_id,
                ))
                logger.info(f"[churn_model] 📉 {t['vendor']} prob={prob:.2f}")
    except Exception as e:
        logger.error(f"[churn_model] Error: {e}")
    return anomalies


def _ml_gcp(transactions: List[Dict], scan_id: str) -> List[Anomaly]:
    """gcp_anomaly_model.pkl — 22 cloud metrics → StandardScaler → IsolationForest."""
    if Models.gcp_anomaly_model is None:
        return []

    anomalies = []
    try:
        features = build_gcp_features(transactions)
        for i, t in enumerate(transactions):
            prob = safe_predict_isolation(Models.gcp_anomaly_model, features, i)
            if prob >= ML_THRESHOLD:
                anomalies.append(_make_anomaly(
                    "cloud_anomaly", t["vendor"], float(t["amount"]), prob, [t], scan_id,
                ))
                logger.info(f"[gcp_anomaly_model] ☁️  {t['vendor']} prob={prob:.2f}")
    except Exception as e:
        logger.error(f"[gcp_anomaly_model] Error: {e}")
    return anomalies


def _ml_vendor(transactions: List[Dict], scan_id: str) -> List[Anomaly]:
    """
    vendor_xgb_model.pkl — 23 vendor financial metrics.
    Preprocessing done via vendor_preprocessor.pkl (ColumnTransformer) then XGBClassifier.
    """
    if Models.vendor_xgb_model is None:
        return []

    anomalies = []
    try:
        raw_features = build_vendor_features(transactions)

        # Apply vendor_preprocessor if available
        if Models.vendor_preprocessor is not None:
            try:
                processed = Models.vendor_preprocessor.transform(raw_features)
                features_for_model = pd.DataFrame(processed)
            except Exception as prep_err:
                logger.warning(f"[vendor_preprocessor] Preprocess failed, using raw: {prep_err}")
                features_for_model = raw_features
        else:
            features_for_model = raw_features

        for i, t in enumerate(transactions):
            try:
                row = features_for_model.iloc[[i]]
                proba = Models.vendor_xgb_model.predict_proba(row)
                prob = float(proba[0][1]) if proba.shape[1] > 1 else float(proba[0][0])
            except Exception as pred_err:
                logger.debug(f"[vendor_xgb_model] predict failed at {i}: {pred_err}")
                prob = 0.0

            if prob >= ML_THRESHOLD:
                anomalies.append(_make_anomaly(
                    "vendor_anomaly", t["vendor"], float(t["amount"]), prob, [t], scan_id,
                ))
                logger.info(f"[vendor_xgb_model] 🏭 {t['vendor']} prob={prob:.2f}")

    except Exception as e:
        logger.error(f"[vendor_xgb_model] Error: {e}")
    return anomalies





# ── Main Entry Point ──────────────────────────────────────────────────────

def run_detection(db: Session, scan_id: str) -> List[Anomaly]:
    """
    Run all detectors (rule-based + 4 ML models separately), deduplicate, and persist.
    """
    txns_orm = db.query(Transaction).all()
    transactions = [
        {
            "transaction_id": t.transaction_id,
            "vendor": t.vendor,
            "amount": t.amount,
            "date": t.date,
            "category": t.category,
        }
        for t in txns_orm
    ]
    logger.info(f"[AnomalyAgent] 🔍 Running detection on {len(transactions)} transactions")

    all_anomalies: List[Anomaly] = []

    # 1. Rule-based
    all_anomalies += _rule_duplicates(transactions, scan_id)
    all_anomalies += _rule_unused_subscriptions(transactions, scan_id)
    all_anomalies += _rule_idle_cloud(transactions, scan_id)
    all_anomalies += _rule_sla_breach(transactions, scan_id)

    # 2. ML - each model runs separately
    all_anomalies += _ml_fraud(transactions, transactions, scan_id)      # fraud_model.pkl
    all_anomalies += _ml_churn(transactions, scan_id)                    # churn_model.pkl
    all_anomalies += _ml_gcp(transactions, scan_id)                      # gcp_anomaly_model.pkl
    all_anomalies += _ml_vendor(transactions, scan_id)                   # vendor_xgb_model.pkl

    # 3. Deduplicate (Max 1 anomaly per transaction, prioritize variety)
    existing_anomalies = db.query(Anomaly).all()
    seen_txns = set()
    for a in existing_anomalies:
        if a.evidence_records and len(a.evidence_records) > 0:
            seen_txns.add(a.evidence_records[0].get("transaction_id"))

    # Priority map to ensure variety in the demo dashboard (Rule-based > ML)
    def _priority(type_):
        priorities = {
            "duplicate_payment": 8,
            "idle_cloud_resource": 7,
            "unused_subscription": 6,
            "sla_breach": 5,
            "cloud_anomaly": 4,
            "fraud_detected": 3,
            "churn_risk": 2,
            "vendor_anomaly": 1  # Lowest priority because it flags too aggressively on demo data
        }
        return priorities.get(type_, 0)

    txn_to_anomaly = {}
    for a in all_anomalies:
        if not a.evidence_records:
            continue
        txn_id = a.evidence_records[0].get("transaction_id")
        
        # Skip if this transaction already has an anomaly in the database
        if txn_id in seen_txns:
            continue
            
        # Keep the anomaly with the highest priority score
        if txn_id not in txn_to_anomaly:
            txn_to_anomaly[txn_id] = a
        else:
            p_new = _priority(a.type)
            p_old = _priority(txn_to_anomaly[txn_id].type)
            if p_new > p_old:
                txn_to_anomaly[txn_id] = a

    unique = list(txn_to_anomaly.values())

    # 4. Persist
    for a in unique:
        db.add(a)
    try:
        db.commit()
        total_exposure = sum(a.affected_amount_inr or 0 for a in unique)
        total_savings = sum(a.savings_inr or 0 for a in unique)
        logger.info(
            f"[AnomalyAgent] ✅ {len(unique)} anomalies saved | "
            f"Total exposure: ₹{total_exposure:,.0f} | Projected savings: ₹{total_savings:,.0f}"
        )
        logger.info(
            f"  fraud:{sum(1 for a in unique if a.type=='fraud_detected')} | "
            f"churn:{sum(1 for a in unique if a.type=='churn_risk')} | "
            f"cloud:{sum(1 for a in unique if a.type=='cloud_anomaly')} | "
            f"vendor:{sum(1 for a in unique if a.type=='vendor_anomaly')} | "
            f"rules:{sum(1 for a in unique if a.type in ['duplicate_payment','unused_subscription','idle_cloud_resource','sla_breach'])}"
        )
    except Exception as e:
        db.rollback()
        logger.error(f"[AnomalyAgent] DB commit failed: {e}")
        return []

    return unique
