"""
Ingestion Agent — parses CSV/JSON files into a unified transaction schema
and persists them to SQLite.
"""
import uuid
import logging
import json
from pathlib import Path
from typing import List

import pandas as pd
from sqlalchemy.orm import Session

from app.db.models import Transaction

logger = logging.getLogger(__name__)

# ── Column name aliases ────────────────────────────────────────────────────
_FIELD_ALIASES = {
    "transaction_id": ["transaction_id", "txn_id", "id", "ref", "reference", "order_id"],
    "vendor":         ["vendor", "vendor_name", "merchant", "supplier", "company", "payee"],
    "amount":         ["amount_inr", "amount", "total", "value", "price", "cost", "charge", "inr", "usd", "amount_usd", "invoice_amount"],
    "date":           ["date", "transaction_date", "txn_date", "created_at", "timestamp", "period"],
    "category":       ["category", "type", "service_type", "expense_type", "label", "tag"],
}


def _resolve_column(df_cols: List[str], field: str) -> str | None:
    """Return the first matching column alias for a logical field."""
    lower_cols = {c.lower(): c for c in df_cols}
    for alias in _FIELD_ALIASES[field]:
        if alias.lower() in lower_cols:
            return lower_cols[alias.lower()]
    return None


def _normalize_df(df: pd.DataFrame, source_file: str) -> List[dict]:
    """Map raw DataFrame columns → unified schema rows."""
    records = []
    col_map = {}
    for field in _FIELD_ALIASES:
        col_map[field] = _resolve_column(df.columns.tolist(), field)

    for i, row in df.iterrows():
        txn_id_col = col_map.get("transaction_id")
        raw_amount = float(row[col_map["amount"]]) if col_map["amount"] else 0.0
        if raw_amount <= 0:
            logger.warning(f"[IngestionAgent] ⚠️ Row {i}: amount is {raw_amount} (col_map={col_map['amount']}, raw={row.get(col_map['amount'],'N/A')})")
        record = {
            "transaction_id": str(row[txn_id_col]) if txn_id_col else f"TXN-{uuid.uuid4().hex[:8].upper()}",
            "vendor":         str(row[col_map["vendor"]]) if col_map["vendor"] else "Unknown",
            "amount":         raw_amount,
            "date":           str(row[col_map["date"]]) if col_map["date"] else "2024-01-01",
            "category":       str(row[col_map["category"]]) if col_map["category"] else "General",
            "raw_data":       row.to_dict(),
            "source_file":    source_file,
        }
        # Clean up any NaN values in raw_data
        record["raw_data"] = {k: (None if pd.isna(v) else v) for k, v in record["raw_data"].items()}
        records.append(record)

    return records


def ingest_file(file_path: str, db: Session) -> int:
    """
    Parse a CSV or JSON file, normalize to unified schema, and save to DB.
    Returns the number of transactions ingested.
    """
    path = Path(file_path)
    logger.info(f"[IngestionAgent] Processing file: {path.name}")

    try:
        if path.suffix.lower() == ".json":
            with open(path, "r") as f:
                raw = json.load(f)
            df = pd.DataFrame(raw if isinstance(raw, list) else [raw])
        else:
            df = pd.read_csv(path)
    except Exception as e:
        logger.error(f"[IngestionAgent] Failed to read {path.name}: {e}")
        return 0

    if df.empty:
        logger.warning(f"[IngestionAgent] {path.name} is empty — skipping.")
        return 0

    logger.info(f"[IngestionAgent] {len(df)} rows read from {path.name}.")
    logger.info(f"[IngestionAgent] 📋 Columns: {df.columns.tolist()}")
    logger.info(f"[IngestionAgent] 🔍 First 3 rows:\n{df.head(3).to_string()}")

    records = _normalize_df(df, path.name)
    count = 0
    for rec in records:
        txn = Transaction(**rec)
        db.add(txn)
        count += 1

    try:
        db.commit()
        logger.info(f"[IngestionAgent] ✅ Committed {count} transactions from {path.name}")
    except Exception as e:
        db.rollback()
        logger.error(f"[IngestionAgent] DB commit failed: {e}")
        return 0

    return count


def ingest_multiple(file_paths: List[str], db: Session) -> int:
    """Ingest multiple files and return total count."""
    total = 0
    for fp in file_paths:
        total += ingest_file(fp, db)
    return total
