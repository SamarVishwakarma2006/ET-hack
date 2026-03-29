"""
Pydantic schemas for API request/response validation.
"""
from __future__ import annotations
from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, Field


# ── Input ──────────────────────────────────────────────────────────────────

class TransactionIn(BaseModel):
    transaction_id: str
    vendor: str
    amount: float
    date: str
    category: str


# ── Output ─────────────────────────────────────────────────────────────────

class AnomalyOut(BaseModel):
    anomaly_id: str
    type: str
    severity: str
    confidence: float
    affected_amount_inr: float
    savings_inr: float = 0.0
    vendor: str
    detected_at: datetime
    evidence_records: List[Any] = []
    llm_explanation: Optional[str] = None
    recommended_actions: List[str] = []
    status: str = "open"

    class Config:
        from_attributes = True


class ActionOut(BaseModel):
    id: str
    anomaly_id: str
    action_type: str
    action_source: str
    status: str
    savings_inr: float
    vendor: str
    details: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class MetricsOut(BaseModel):
    total_savings_inr: float
    anomalies_detected: int
    actions_taken: int
    pending_approvals: int
    high_severity: int
    medium_severity: int
    low_severity: int
    recovered_inr: float


class ScanResponse(BaseModel):
    scan_id: str
    status: str
    transactions_ingested: int
    anomalies_detected: int
    actions_triggered: int
    message: str


class ApproveRequest(BaseModel):
    notes: Optional[str] = None


class UploadResponse(BaseModel):
    status: str
    files_received: List[str]
    transactions_ingested: int
    message: str
