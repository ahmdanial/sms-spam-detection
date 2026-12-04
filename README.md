# OffSpam: SMS Spam Detection

*Spam off. Ham on.*

An interactive web app for the CSNB5213 SMS spam classification project. It has a live detection studio that uses the **real trained scikit-learn pipeline**, a model performance dashboard, a dataset explorer, an interactive walkthrough of the ML workflow, and the project methodology.

```
spam.csv ──► backend/train.py ──► backend/model/*.joblib ──► FastAPI (/api/predict) ──► Next.js frontend
                     └──► experiment.json (dashboard data) ──────────────────────────────┘
```

## Run it (Windows / PowerShell)

**1. Backend (Python 3.11+)**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python train.py
.venv\Scripts\python -m uvicorn app:app --port 8000
```

`train.py` replicates the notebook exactly: cleaning, the stratified 80/20 split with `random_state=42`, TF-IDF with 3,000 terms and English stop words, and a 5-fold grid search over LR `C` and NB `alpha`. It then asserts that the selected model reproduces the notebook's confusion matrix (896 / 4 / 17 / 109), saves the fitted pipelines, and writes `experiment.json` (also copied into `frontend/src/data/`).

**2. Frontend (Node 20+)**, in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. Next.js proxies `/api/*` to `http://127.0.0.1:8000`. Set `BACKEND_URL` to change the target.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Is the model loaded? |
| `POST` | `/api/predict` | `{"message": "..."}` → prediction from the persisted pipeline |
| `GET` | `/api/experiment` | Historical evaluation results |

Successful `/api/predict` response:

```json
{
  "status": "success",
  "prediction": "spam",
  "model": "Multinomial Naive Bayes",
  "probability": {"ham": 0.0003, "spam": 0.9997},
  "terms": [{"term": "prize", "tfidf": 0.41, "weight": 3.2, "contribution": 1.31}],
  "comparison": {"model": "Logistic Regression", "prediction": "spam", "probability_spam": 0.98},
  "cleaned_text": "congratulations claim your free cash prize now"
}
```

* An empty message, or one longer than 1,000 characters, returns **422** with a readable `detail`.
* A message with no vocabulary terms returns `status: "no_known_terms"` and `prediction: null`. This matches notebook Section 8: the model is not asked to guess.
* Probabilities come from the fitted model's `predict_proba`. Word contributions are an exact decomposition of the Naive Bayes log-odds (TF-IDF value × log-likelihood ratio, plus the class prior).
* If the backend is down, the UI shows "Classification unavailable" and no result.

## Notes on the figures

The dashboard shows the figures **reported in the notebook** (`reported` in `experiment.json`). A local retrain reproduces the selected Naive Bayes model exactly. Logistic Regression differs by one test message (25 missed spam locally versus 24 in the notebook) because of numerical differences between environments. The site states this and stores both sets of figures.

## Deploying to Vercel

`vercel.json` at the repo root deploys both folders as **one Vercel project** using services:

* `frontend` (Next.js) is public at `/`.
* `backend` (FastAPI) is public at `/api/*`. Vercel passes the full path, so `/api/predict` reaches the `@app.post("/api/predict")` route unchanged.

The browser calls `/api/*` on the same domain, so no `BACKEND_URL`, CORS or binding is needed in production. On Vercel the Next.js `/api` proxy is switched off (`process.env.VERCEL`); it is only used for local `npm run dev`.

The backend installs only `requirements.txt` (scikit-learn, numpy, joblib, fastapi) on Python 3.12. The trained `backend/model/*.joblib` files must be committed. To test all services together locally, run `vercel dev` from the repo root.
