"""
ML Model singleton loader.
All models are loaded ONCE at startup and reused across all requests.
Models are expected in the `backend/models/` directory.
"""
import os
import logging
import joblib
from pathlib import Path

logger = logging.getLogger(__name__)

# ── Resolve model directory ──────────────────────────────────────────────────
# load_models.py is at:  ET-hack/backend/app/models/load_models.py
# Project root (pkls):   ET-hack/                              → 4 parents up
# backend/models/:        ET-hack/backend/models/               → 3 parents up + "models"
BACKEND_MODELS_DIR = Path(__file__).resolve().parent.parent.parent / "models"   # backend/models/
PROJECT_ROOT       = Path(__file__).resolve().parent.parent.parent.parent        # ET-hack/

_CANDIDATES = [
    PROJECT_ROOT,          # The .pkl files live here directly
    BACKEND_MODELS_DIR,    # Fallback if user copies .pkl files here
]



def _find_model(filename: str) -> Path | None:
    for directory in _CANDIDATES:
        path = directory / filename
        if path.exists():
            return path
    return None


def _safe_load(filename: str):
    path = _find_model(filename)
    if path is None:
        logger.warning(f"Model file not found: {filename}. Detection will rely on rule-based fallback.")
        return None
    try:
        model = joblib.load(path)
        logger.info(f"✅ Loaded model: {filename} from {path}")
        return model
    except AttributeError as exc:
        # anomaly_pipeline (1).pkl requires a custom 'preprocess' class from __main__.
        # We inject a stub into sys.modules to satisfy unpickling.
        if "preprocess" in str(exc).lower() or "__main__" in str(exc):
            logger.warning(f"⚠️  {filename} requires custom __main__ class — injecting stub...")
            try:
                import types, sys
                stub_module = types.ModuleType("__main__")
                class preprocess:
                    """Stub for the custom preprocess transformer."""
                    def fit(self, X, y=None): return self
                    def transform(self, X): return X
                    def fit_transform(self, X, y=None): return X
                stub_module.preprocess = preprocess
                original_main = sys.modules.get("__main__")
                sys.modules["__main__"] = stub_module
                model = joblib.load(path)
                sys.modules["__main__"] = original_main
                logger.info(f"✅ Loaded model (with stub): {filename}")
                return model
            except Exception as inner:
                logger.error(f"❌ Still failed to load {filename} with stub: {inner}")
                return None
        logger.error(f"❌ Failed to load {filename}: {exc}")
        return None
    except ModuleNotFoundError as exc:
        logger.error(f"❌ Missing dependency for {filename}: {exc}. Install it with: pip install {str(exc).split()[-1]}")
        return None
    except Exception as exc:
        logger.error(f"❌ Failed to load {filename}: {exc}")
        return None


class _ModelRegistry:
    """Singleton that holds all loaded ML models."""

    def __init__(self):
        self.churn_model = None
        self.fraud_model = None
        self.gcp_anomaly_model = None
        self.vendor_xgb_model = None
        self.anomaly_pipeline = None
        self.vendor_preprocessor = None
        self._loaded = False

    def load_all(self):
        if self._loaded:
            return
        logger.info("🔄 Loading ML models into memory…")
        self.churn_model = _safe_load("churn_model.pkl")
        self.fraud_model = _safe_load("fraud_model.pkl")
        self.gcp_anomaly_model = _safe_load("gcp_anomaly_model.pkl")
        self.vendor_xgb_model = _safe_load("vendor_xgb_model.pkl")
        self.anomaly_pipeline = _safe_load("anomaly_pipeline (1).pkl")
        self.vendor_preprocessor = _safe_load("vendor_preprocessor.pkl")
        self._loaded = True
        loaded = sum(
            1 for m in [
                self.churn_model, self.fraud_model, self.gcp_anomaly_model,
                self.vendor_xgb_model, self.anomaly_pipeline, self.vendor_preprocessor
            ] if m is not None
        )
        logger.info(f"✅ Model loading complete: {loaded}/6 models ready.")

    @property
    def is_ready(self) -> bool:
        return self._loaded


# Global singleton
Models = _ModelRegistry()
