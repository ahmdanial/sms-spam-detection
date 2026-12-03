"""FastAPI inference service for the SMS spam classifier.

Run (from the backend folder):
    .venv\\Scripts\\python -m uvicorn app:app --port 8000

Endpoints
    GET  /api/health     model loaded? which model?
    POST /api/predict    classify one SMS with the persisted, already-fitted pipeline
    GET  /api/experiment the historical evaluation results (separate from live predictions)
"""
from __future__ import annotations

import json
import time
from pathlib import Path

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ml.pipeline import preprocess_text

MODEL_DIR = Path(__file__).resolve().parent / "model"
MAX_CHARS = 1000

app = FastAPI(title="SMS Spam Detection API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

try:
    SELECTED = joblib.load(MODEL_DIR / "selected_pipeline.joblib")
    LR = joblib.load(MODEL_DIR / "lr_pipeline.joblib")
    EXPERIMENT = json.loads((MODEL_DIR / "experiment.json").read_text(encoding="utf-8"))
    LOAD_ERROR = None
except FileNotFoundError as exc:  # model not trained yet
    SELECTED = LR = EXPERIMENT = None
    LOAD_ERROR = f"Model files missing ({exc.filename}). Run `python train.py` first."

SELECTED_NAME = "Multinomial Naive Bayes"
LABELS = {0: "ham", 1: "spam"}


class PredictRequest(BaseModel):
    message: str = Field(..., description="Raw SMS text")


def _require_model():
    if SELECTED is None:
        raise HTTPException(status_code=503, detail=LOAD_ERROR)


def _nb_explanation(cleaned: str):
    """Exact decomposition of the NB log-odds for this message.

    log P(spam|x) - log P(ham|x) = prior_log_odds + sum_i x_i * (log θ_spam,i - log θ_ham,i)
    """
    tfidf = SELECTED.named_steps["words"]
    nb = SELECTED.named_steps["model"]
    x = tfidf.transform([cleaned]).tocoo()
    names = tfidf.get_feature_names_out()
    llr = nb.feature_log_prob_[1] - nb.feature_log_prob_[0]
    prior = float(nb.class_log_prior_[1] - nb.class_log_prior_[0])
    terms = [{"term": str(names[j]), "tfidf": round(float(v), 4),
              "weight": round(float(llr[j]), 4), "contribution": round(float(v * llr[j]), 4)}
             for j, v in zip(x.col, x.data)]
    terms.sort(key=lambda t: abs(t["contribution"]), reverse=True)
    return x.nnz, terms, prior


@app.get("/api/health")
def health():
    return {"status": "ok" if SELECTED is not None else "unavailable",
            "model": SELECTED_NAME if SELECTED is not None else None,
            "detail": LOAD_ERROR}


@app.get("/api/experiment")
def experiment():
    _require_model()
    return EXPERIMENT


@app.post("/api/predict")
def predict(req: PredictRequest):
    _require_model()
    message = req.message
    if not message or not message.strip():
        raise HTTPException(status_code=422, detail="Message is empty. Type or paste an SMS to analyse.")
    if len(message) > MAX_CHARS:
        raise HTTPException(status_code=422, detail=f"Message is longer than {MAX_CHARS} characters.")

    t0 = time.perf_counter()
    cleaned = preprocess_text(message)
    n_known, terms, prior = _nb_explanation(cleaned) if cleaned else (0, [], 0.0)
    base = {"model": SELECTED_NAME, "cleaned_text": cleaned,
            "tokens_known": n_known, "tokens_total": len(cleaned.split()) if cleaned else 0}

    if not cleaned or n_known == 0:
        # Same safeguard as notebook Section 8: no vocabulary evidence → no verdict.
        return {**base, "status": "no_known_terms", "prediction": None,
                "detail": "None of the words in this message appear in the model's 3,000-term "
                          "vocabulary, so there is no evidence to classify it."}

    proba = SELECTED.predict_proba([cleaned])[0]
    pred = int(SELECTED.predict([cleaned])[0])
    lr_pred = int(LR.predict([cleaned])[0])
    lr_proba = LR.predict_proba([cleaned])[0]
    log_odds = prior + sum(t["contribution"] for t in terms)

    return {
        **base,
        "status": "success",
        "prediction": LABELS[pred],
        # Probabilities come straight from the fitted model's predict_proba.
        "probability": {"ham": round(float(proba[0]), 6), "spam": round(float(proba[1]), 6)},
        "log_odds": round(float(log_odds), 4),
        "prior_log_odds": round(prior, 4),
        "terms": terms[:12],
        "comparison": {"model": "Logistic Regression", "prediction": LABELS[lr_pred],
                       "probability_spam": round(float(lr_proba[1]), 6)},
        "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
    }
