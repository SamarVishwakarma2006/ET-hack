"""
SQLAlchemy ORM models: Transaction, Anomaly, ActionLog.
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Float, DateTime, Boolean, Text, Integer, JSON
)
from app.db.database import Base


def _now():
    return datetime.now(timezone.utc)


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    transaction_id = Column(String, index=True)
    vendor = Column(String, index=True)
    amount = Column(Float)
    date = Column(String)
    category = Column(String)
    raw_data = Column(JSON, nullable=True)
    ingested_at = Column(DateTime, default=_now)
    source_file = Column(String, nullable=True)


class Anomaly(Base):
    __tablename__ = "anomalies"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    anomaly_id = Column(String, unique=True, index=True, default=lambda: str(uuid.uuid4()))
    type = Column(String)           # duplicate_payment | unused_subscription | idle_cloud | sla_breach | vendor_anomaly
    severity = Column(String)       # HIGH | MEDIUM | LOW
    confidence = Column(Float)      # 0.0 – 1.0
    affected_amount_inr = Column(Float, default=0.0)
    savings_inr = Column(Float, default=0.0)      # Projected savings based on type formula
    vendor = Column(String)
    detected_at = Column(DateTime, default=_now)
    evidence_records = Column(JSON, default=list)
    llm_explanation = Column(Text, nullable=True)
    recommended_actions = Column(JSON, default=list)
    status = Column(String, default="open")  # open | approved | rejected | actioned
    scan_id = Column(String, nullable=True, index=True)


class ActionLog(Base):
    __tablename__ = "action_logs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    anomaly_id = Column(String, index=True)
    action_type = Column(String)    # cancel_subscription | block_payment | send_alert | escalate
    action_source = Column(String)  # auto | manual
    status = Column(String, default="pending")  # pending | approved | rejected | executed
    savings_inr = Column(Float, default=0.0)
    vendor = Column(String)
    details = Column(Text, nullable=True)
    executed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=_now)
    scan_id = Column(String, nullable=True, index=True)
