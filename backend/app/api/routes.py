"""
FastAPI API Routes — all endpoints exposed to the React frontend.
"""
import os
import logging
import shutil
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, BackgroundTasks
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Anomaly, ActionLog
from app.schemas.anomaly_schema import (
    AnomalyOut, ActionOut, MetricsOut, ScanResponse, UploadResponse, ApproveRequest
)
from app.agents.orchestrator import run_pipeline
from app.services.action_service import approve_action, reject_action, get_total_savings

logger = logging.getLogger(__name__)
router = APIRouter()

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# ── Health ─────────────────────────────────────────────────────────────────

@router.get("/health")
async def health():
    return {"status": "ok", "service": "Kostra AI Backend"}


# ── Upload ─────────────────────────────────────────────────────────────────

@router.post("/upload", response_model=UploadResponse)
async def upload_files(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """Accept CSV/JSON files, save them, and run the full ingestion → scan pipeline."""
    saved_paths = []
    for file in files:
        if not file.filename.endswith((".csv", ".json")):
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.filename}")
        dest = UPLOAD_DIR / file.filename
        with open(dest, "wb") as f:
            shutil.copyfileobj(file.file, f)
        saved_paths.append(str(dest))
        logger.info(f"[Routes] Saved upload: {file.filename}")

    # Run full pipeline immediately
    result = run_pipeline(saved_paths, db)

    return UploadResponse(
        status="success",
        files_received=[f.filename for f in files],
        transactions_ingested=result["transactions_ingested"],
        message=result["message"],
    )


# ── Scan (re-run on existing data) ────────────────────────────────────────

@router.post("/scan", response_model=ScanResponse)
async def scan(db: Session = Depends(get_db)):
    """Trigger the full detection pipeline on all existing transactions."""
    result = run_pipeline([], db)
    return ScanResponse(**result)


# ── Anomalies ─────────────────────────────────────────────────────────────

@router.get("/anomalies", response_model=List[AnomalyOut])
async def get_anomalies(
    status: str = None,
    severity: str = None,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(Anomaly)
    if status:
        query = query.filter(Anomaly.status == status)
    if severity:
        query = query.filter(Anomaly.severity == severity.upper())
    anomalies = query.order_by(Anomaly.detected_at.desc()).limit(limit).all()
    return anomalies


@router.get("/anomalies/{anomaly_id}", response_model=AnomalyOut)
async def get_anomaly(anomaly_id: str, db: Session = Depends(get_db)):
    anomaly = db.query(Anomaly).filter(Anomaly.anomaly_id == anomaly_id).first()
    if not anomaly:
        raise HTTPException(status_code=404, detail="Anomaly not found")
    return anomaly


# ── Actions ────────────────────────────────────────────────────────────────

@router.get("/actions", response_model=List[ActionOut])
async def get_actions(
    status: str = None,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(ActionLog)
    if status:
        query = query.filter(ActionLog.status == status)
        
    from sqlalchemy import nullslast
    return query.order_by(
        nullslast(ActionLog.executed_at.desc()),
        ActionLog.created_at.desc()
    ).limit(limit).all()


# ── Approval Queue ─────────────────────────────────────────────────────────

@router.get("/approval-queue", response_model=List[ActionOut])
async def get_approval_queue(db: Session = Depends(get_db)):
    """Return all pending (manual) actions awaiting human approval."""
    actions = (
        db.query(ActionLog)
        .filter(ActionLog.status == "pending", ActionLog.action_source == "manual")
        .order_by(ActionLog.created_at.desc())
        .all()
    )
    return actions


@router.post("/approve/{action_id}", response_model=ActionOut)
async def approve(action_id: str, body: ApproveRequest = None, db: Session = Depends(get_db)):
    action = approve_action(action_id, db)
    if not action:
        raise HTTPException(status_code=404, detail="Action not found")
    return action


@router.post("/reject/{action_id}", response_model=ActionOut)
async def reject(action_id: str, body: ApproveRequest = None, db: Session = Depends(get_db)):
    action = reject_action(action_id, db)
    if not action:
        raise HTTPException(status_code=404, detail="Action not found")
    return action


# ── Metrics / Summary ──────────────────────────────────────────────────────

@router.get("/metrics", response_model=MetricsOut)
async def get_metrics(db: Session = Depends(get_db)):
    """Dashboard summary — total savings, anomalies, actions, pending approvals."""
    all_anomalies = db.query(Anomaly).all()
    all_actions = db.query(ActionLog).all()

    pending = [a for a in all_actions if a.status == "pending"]
    executed = [a for a in all_actions if a.status == "executed"]

    # total_savings = projected savings across ALL detected anomalies
    total_savings = sum((a.savings_inr or 0) for a in all_anomalies)
    # recovered = savings from already-executed actions only
    recovered = sum((a.savings_inr or 0) for a in executed)

    return MetricsOut(
        total_savings_inr=round(total_savings, 2),
        anomalies_detected=len(all_anomalies),
        actions_taken=len(executed),
        pending_approvals=len(pending),
        high_severity=sum(1 for a in all_anomalies if a.severity == "HIGH"),
        medium_severity=sum(1 for a in all_anomalies if a.severity == "MEDIUM"),
        low_severity=sum(1 for a in all_anomalies if a.severity == "LOW"),
        recovered_inr=round(recovered, 2),
    )


# ── Reset (useful for demos) ───────────────────────────────────────────────

@router.delete("/reset")
async def reset_database(db: Session = Depends(get_db)):
    """Wipe all data — useful for demo resets."""
    from app.db.models import Transaction
    db.query(ActionLog).delete()
    db.query(Anomaly).delete()
    db.query(Transaction).delete()
    db.commit()
    # Clear LLM cache
    from app.agents.decision_agent import _llm_cache
    _llm_cache.clear()
    logger.info("[Routes] ⚠️  Database reset by user.")
    return {"status": "reset", "message": "All data cleared."}
