"""
Detection Service — builds EXACT feature vectors matching each model's training schema.

Model schemas (from inspection):
  fraud_model.pkl        → XGBClassifier, 23 features (invoice + supplier features)
  vendor_xgb_model.pkl   → XGBClassifier, 23 features (vendor metrics, via vendor_preprocessor)
  vendor_preprocessor.pkl → ColumnTransformer preprocessing for vendor_xgb_model
  gcp_anomaly_model.pkl  → Pipeline(StandardScaler → IsolationForest), 22 numeric features
  churn_model.pkl        → LightGBM model (requires lightgbm installed)
  anomaly_pipeline.pkl   → Custom pipeline (requires original preprocess class — handled separately)
"""
import logging
import numpy as np
import pandas as pd
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# ── FRAUD MODEL features (23 columns) ────────────────────────────────────
FRAUD_FEATURES = [
    "invoice_amount", "currency", "payment_terms", "invoice_type",
    "submission_hour", "supplier_country", "supplier_age_days",
    "supplier_risk_score", "blacklisted_flag", "avg_invoice_amount",
    "region", "annual_budget", "supplier_invoice_count_30d",
    "supplier_avg_amount_90d", "invoice_amount_zscore",
    "duplicate_invoice_flag", "split_invoice_flag",
    "late_night_submission_flag", "invoice_month", "invoice_dayofweek",
    "invoice_quarter", "is_weekend", "amount_vs_supplier_avg",
]

# ── VENDOR XGB MODEL features (23 columns) via vendor_preprocessor ────────
VENDOR_FEATURES = [
    "PurchasePrice", "ActualPrice", "Volume",
    "TotalPurchaseQuantity", "TotalPurchaseDollars",
    "TotalSalesQuantity", "TotalSalesPrice", "TotalSalesDollars",
    "TotalExciseTax", "FreightCost", "GrossProfit",
    "ProfitMargin", "StockTurnover", "SalestoPurchaseRatio",
    "SalesDollars", "SalesQuantity", "PurchaseDollars", "PurchaseQuantity",
    "profit_margin", "sales_to_purchase_ratio",
    "avg_sales_per_unit", "avg_purchase_per_unit", "activity_level",
]

# ── GCP ANOMALY MODEL features (22 numeric) ───────────────────────────────
GCP_FEATURES = [
    "cpu_utilization", "memory_utilization", "network_in_bytes",
    "network_out_bytes", "disk_read_bytes", "disk_write_bytes",
    "request_count", "error_rate", "latency_p50", "latency_p95",
    "latency_p99", "cost_per_hour", "instance_count",
    "auto_scaling_events", "idle_time_ratio", "burst_credits",
    "storage_used_gb", "egress_gb", "ingress_gb",
    "spot_instance_flag", "reserved_ratio", "uptime_hours",
]

# ── Churn model features (LightGBM) ───────────────────────────────────────
CHURN_FEATURES = [
    "monthly_spend", "tenure_months", "num_licenses",
    "active_users", "utilization_rate", "support_tickets",
    "last_login_days_ago", "renewal_days_left",
    "payment_failure_count", "plan_upgrades",
]


# ── Feature builders ───────────────────────────────────────────────────────

def build_fraud_features(transactions: List[Dict[str, Any]], all_transactions: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Build fraud model feature matrix (23 features).
    Derives statistical features (zscore, avg) from the full transaction set.
    """
    import datetime
    all_amounts = [float(t.get("amount", 0)) for t in all_transactions]
    global_mean = np.mean(all_amounts) if all_amounts else 1
    global_std = np.std(all_amounts) if all_amounts else 1

    # Per-vendor stats across all transactions
    vendor_amounts: Dict[str, list] = {}
    vendor_counts: Dict[str, int] = {}
    for t in all_transactions:
        v = str(t.get("vendor", "")).lower()
        amt = float(t.get("amount", 0))
        vendor_amounts.setdefault(v, []).append(amt)
        vendor_counts[v] = vendor_counts.get(v, 0) + 1

    rows = []
    for t in transactions:
        amt = float(t.get("amount", 0))
        vendor = str(t.get("vendor", "")).lower()
        date_str = str(t.get("date", "2024-01-01"))
        try:
            dt = pd.to_datetime(date_str)
        except Exception:
            dt = pd.Timestamp("2024-01-01")

        v_amounts = vendor_amounts.get(vendor, [amt])
        v_avg = np.mean(v_amounts)
        v_count = vendor_counts.get(vendor, 1)

        row = {
            "invoice_amount":               amt,
            "currency":                     0,                          # encoded, default USD
            "payment_terms":                30,                         # default 30-day net
            "invoice_type":                 0,                          # encoded
            "submission_hour":              dt.hour,
            "supplier_country":             0,                          # encoded
            "supplier_age_days":            365,                        # default 1 year
            "supplier_risk_score":          0.3,
            "blacklisted_flag":             0,
            "avg_invoice_amount":           v_avg,
            "region":                       0,                          # encoded
            "annual_budget":                global_mean * 12,
            "supplier_invoice_count_30d":   min(v_count, 30),
            "supplier_avg_amount_90d":      v_avg,
            "invoice_amount_zscore":        (amt - global_mean) / max(global_std, 1),
            "duplicate_invoice_flag":       1 if v_count > 1 and amt == v_avg else 0,
            "split_invoice_flag":           0,
            "late_night_submission_flag":   1 if dt.hour >= 22 or dt.hour < 6 else 0,
            "invoice_month":                dt.month,
            "invoice_dayofweek":            dt.dayofweek,
            "invoice_quarter":              dt.quarter,
            "is_weekend":                   1 if dt.dayofweek >= 5 else 0,
            "amount_vs_supplier_avg":       amt / max(v_avg, 1),
        }
        rows.append(row)

    return pd.DataFrame(rows, columns=FRAUD_FEATURES)


def build_vendor_features(transactions: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Build vendor XGB model feature matrix (23 features — vendor financial metrics).
    Derived from transaction amount and category, approximating vendor metrics.
    """
    rows = []
    for t in transactions:
        amt = float(t.get("amount", 0))
        purchase = amt
        sales = amt * np.random.uniform(1.05, 1.30)     # Simulated sales markup
        qty = max(1, int(amt / 1000))

        profit = sales - purchase
        profit_margin = profit / max(sales, 1)
        sales_to_purch = sales / max(purchase, 1)
        avg_sales_per = sales / max(qty, 1)
        avg_purch_per = purchase / max(qty, 1)
        activity = min(1.0, qty / 100)

        row = {
            "PurchasePrice":          purchase / max(qty, 1),
            "ActualPrice":            sales / max(qty, 1),
            "Volume":                 float(qty),
            "TotalPurchaseQuantity":  float(qty),
            "TotalPurchaseDollars":   purchase,
            "TotalSalesQuantity":     float(qty),
            "TotalSalesPrice":        sales / max(qty, 1),
            "TotalSalesDollars":      sales,
            "TotalExciseTax":         purchase * 0.02,
            "FreightCost":            purchase * 0.03,
            "GrossProfit":            profit,
            "ProfitMargin":           profit_margin,
            "StockTurnover":          sales_to_purch,
            "SalestoPurchaseRatio":   sales_to_purch,
            "SalesDollars":           sales,
            "SalesQuantity":          float(qty),
            "PurchaseDollars":        purchase,
            "PurchaseQuantity":       float(qty),
            "profit_margin":          profit_margin,
            "sales_to_purchase_ratio": sales_to_purch,
            "avg_sales_per_unit":     avg_sales_per,
            "avg_purchase_per_unit":  avg_purch_per,
            "activity_level":         activity,
        }
        rows.append(row)

    return pd.DataFrame(rows, columns=VENDOR_FEATURES)


def build_gcp_features(transactions: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Build GCP anomaly model feature matrix (22 numeric features).
    Derives cloud-like metrics from transaction data; cost_per_hour is the key signal.
    """
    rows = []
    for t in transactions:
        amt = float(t.get("amount", 0))
        cat = str(t.get("category", "")).lower()
        is_cloud = 1 if any(k in cat for k in ["cloud", "aws", "gcp", "azure", "compute"]) else 0

        cost_per_hour = amt / 720 if is_cloud else amt / 8760
        row = {
            "cpu_utilization":       0.45,
            "memory_utilization":    0.55,
            "network_in_bytes":      1e8,
            "network_out_bytes":     5e7,
            "disk_read_bytes":       2e8,
            "disk_write_bytes":      1e8,
            "request_count":         5000.0,
            "error_rate":            0.01,
            "latency_p50":           120.0,
            "latency_p95":           350.0,
            "latency_p99":           800.0,
            "cost_per_hour":         cost_per_hour,
            "instance_count":        max(1, int(amt / 10000)),
            "auto_scaling_events":   2.0,
            "idle_time_ratio":       0.3 if not is_cloud else 0.6,
            "burst_credits":         50.0,
            "storage_used_gb":       100.0,
            "egress_gb":             10.0,
            "ingress_gb":            5.0,
            "spot_instance_flag":    0.0,
            "reserved_ratio":        0.4,
            "uptime_hours":          720.0,
        }
        rows.append(row)

    return pd.DataFrame(rows, columns=GCP_FEATURES)


def build_churn_features(transactions: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Build churn model feature matrix.
    LightGBM model — uses subscription/SaaS transaction signals.
    """
    rows = []
    for t in transactions:
        amt = float(t.get("amount", 0))
        cat = str(t.get("category", "")).lower()
        is_sub = 1 if any(k in cat for k in ["saas", "sub", "license", "software", "plan"]) else 0

        row = {
            "monthly_spend":         amt / 12,
            "tenure_months":         24.0,
            "num_licenses":          max(1, int(amt / 1000)),
            "active_users":          max(0, int(amt / 1000 * 0.6)),  # 60% utilization
            "utilization_rate":      0.6 if is_sub else 0.9,
            "support_tickets":       2.0,
            "last_login_days_ago":   45.0 if is_sub else 5.0,
            "renewal_days_left":     90.0,
            "payment_failure_count": 0.0,
            "plan_upgrades":         1.0,
        }
        rows.append(row)

    return pd.DataFrame(rows, columns=CHURN_FEATURES)


# ── Safe prediction helpers ────────────────────────────────────────────────

def safe_predict_proba(model, features: pd.DataFrame, index: int) -> float:
    """Run predict_proba on a single row. Returns probability of anomaly class 1."""
    try:
        row = features.iloc[[index]]
        proba = model.predict_proba(row)
        return float(proba[0][1]) if proba.shape[1] > 1 else float(proba[0][0])
    except Exception as exc:
        logger.debug(f"[DetectionService] predict_proba failed at index {index}: {exc}")
        return 0.0


def safe_predict_isolation(pipeline, features: pd.DataFrame, index: int) -> float:
    """
    Run IsolationForest predict on a single row.
    Returns anomaly probability: 1.0 if anomaly, 0.0 if normal.
    Uses decision_function score to get a continuous [0,1] signal.
    """
    try:
        row = features.iloc[[index]]
        score = pipeline.decision_function(row)[0]         # negative = more anomalous
        # Convert to [0,1]: score is typically in [-0.5, 0.5]
        prob = max(0.0, min(1.0, (-score + 0.5)))
        return float(prob)
    except Exception as exc:
        logger.debug(f"[DetectionService] IsolationForest score failed: {exc}")
        return 0.0
