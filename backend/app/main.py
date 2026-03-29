"""
FastAPI application entry point — Kostra AI Backend.
Run with: uvicorn app.main:app --reload --port 8000
"""
import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

# ── Logging setup ─────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create DB tables and load all ML models."""
    logger.info("🚀 Kostra AI Backend starting up…")

    # Create DB tables
    from app.db.database import Base, engine
    from app.db import models as _  # noqa: import triggers model registration
    Base.metadata.create_all(bind=engine)
    logger.info("✅ Database tables created.")

    # Load ML models (singleton)
    from app.models.load_models import Models
    Models.load_all()

    logger.info("✅ Kostra AI Backend is ready.")
    yield
    logger.info("👋 Kostra AI Backend shutting down.")


# ── App factory ────────────────────────────────────────────────────────────
app = FastAPI(
    title="Kostra AI — Cost Leak Detection Backend",
    description=(
        "Multi-agent AI system for autonomous detection of financial anomalies, "
        "cost leaks, fraud, and idle resource charges."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS — allow React dev server ─────────────────────────────────────────
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:3000", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Include routes ────────────────────────────────────────────────────────
from app.api.routes import router  # noqa: E402
app.include_router(router, prefix="/api")

# Root redirect to docs
@app.get("/", include_in_schema=False)
async def root():
    return {"message": "Kostra AI API — visit /docs for Swagger UI", "docs": "/docs"}
