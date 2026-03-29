"""
Orchestrator — runs the full multi-agent pipeline sequentially:
Ingestion → Detection → Decision → Action
"""
import uuid
import logging
import time
from typing import List

from sqlalchemy.orm import Session

from app.agents import ingestion_agent, anomaly_agent, decision_agent, action_agent

logger = logging.getLogger(__name__)


def run_pipeline(file_paths: List[str], db: Session) -> dict:
    """
    Execute the full cost-leak detection pipeline.

    Args:
        file_paths: list of paths to ingested files (may be empty for re-scan)
        db: SQLAlchemy session

    Returns:
        dict with scan_id, counts, and status
    """
    scan_id = str(uuid.uuid4())
    logger.info(f"[Orchestrator] 🚀 Pipeline starting — scan_id={scan_id}")

    # ── 1. INGESTION ──────────────────────────────────────────────────────
    t0 = time.time()
    transactions_ingested = 0
    if file_paths:
        logger.info(f"[Orchestrator] Step 1/4 — Ingestion ({len(file_paths)} files)")
        transactions_ingested = ingestion_agent.ingest_multiple(file_paths, db)
        logger.info(f"[Orchestrator] ✅ Ingested {transactions_ingested} transactions in {time.time()-t0:.2f}s")
    else:
        logger.info("[Orchestrator] Step 1/4 — Ingestion skipped (re-scan mode)")

    # ── 2. DETECTION ──────────────────────────────────────────────────────
    t1 = time.time()
    logger.info("[Orchestrator] Step 2/4 — Anomaly Detection")
    detected_anomalies = anomaly_agent.run_detection(db, scan_id)
    logger.info(
        f"[Orchestrator] ✅ Detected {len(detected_anomalies)} anomalies in {time.time()-t1:.2f}s"
    )

    if not detected_anomalies:
        logger.info("[Orchestrator] No anomalies detected — pipeline complete.")
        return {
            "scan_id": scan_id,
            "status": "completed",
            "transactions_ingested": transactions_ingested,
            "anomalies_detected": 0,
            "actions_triggered": 0,
            "message": "Scan complete. No anomalies detected.",
        }

    # ── 3. DECISION (LLM enrichment) ──────────────────────────────────────
    t2 = time.time()
    logger.info("[Orchestrator] Step 3/4 — LLM Decision Enrichment")
    enriched = decision_agent.enrich_all(detected_anomalies, db)
    logger.info(f"[Orchestrator] ✅ Enriched {len(enriched)} anomalies in {time.time()-t2:.2f}s")

    # ── 4. ACTIONS ────────────────────────────────────────────────────────
    t3 = time.time()
    logger.info("[Orchestrator] Step 4/4 — Action Execution")
    actions = action_agent.run_actions(enriched, db, scan_id)
    logger.info(f"[Orchestrator] ✅ {len(actions)} actions triggered in {time.time()-t3:.2f}s")

    total_time = time.time() - t0
    logger.info(
        f"[Orchestrator] 🏁 Pipeline complete in {total_time:.2f}s | "
        f"Txns: {transactions_ingested} | Anomalies: {len(detected_anomalies)} | Actions: {len(actions)}"
    )

    return {
        "scan_id": scan_id,
        "status": "completed",
        "transactions_ingested": transactions_ingested,
        "anomalies_detected": len(detected_anomalies),
        "actions_triggered": len(actions),
        "message": (
            f"Scan complete. {len(detected_anomalies)} anomalies detected, "
            f"{len(actions)} actions triggered."
        ),
    }
