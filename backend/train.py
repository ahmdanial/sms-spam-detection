"""Train and persist the SMS spam pipelines exactly as in ML_SMS_Project_Report.ipynb.

Usage (from the backend folder):
    .venv\\Scripts\\python train.py            # uses ../spam.csv
    .venv\\Scripts\\python train.py --data path\\to\\spam.csv

Outputs:
    model/selected_pipeline.joblib   fitted winner (Multinomial NB expected)
    model/lr_pipeline.joblib         fitted Logistic Regression (for comparison)
    model/experiment.json            every number the website displays
    ../frontend/src/data/experiment.json  copy consumed by the dashboard
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.base import clone
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score,
                             precision_score, recall_score)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from ml.pipeline import preprocess_text

HERE = Path(__file__).resolve().parent
MODEL_DIR = HERE / "model"
FRONTEND_DATA = HERE.parent / "frontend" / "src" / "data" / "experiment.json"

# Values reported in the notebook; training fails loudly if they drift.
EXPECTED = {
    "raw_rows": 5572, "clean_rows": 5126, "train": 4100, "test": 1026,
    "nb_cm": [[896, 4], [17, 109]],
}

# Figures exactly as reported in the notebook's saved outputs (the official
# experiment, Colab run). The website's dashboard displays these; a local re-run
# is stored alongside under "reproduced" so any numerical drift is visible.
REPORTED = {
    "source": "ML_SMS_Project_Report.ipynb saved outputs (Sections 6.2 and 7.1)",
    "cv_tuning": [
        {"model": "Logistic Regression", "param": "C", "value": 1, "mean_f1": 80.82, "best": False},
        {"model": "Logistic Regression", "param": "C", "value": 3, "mean_f1": 88.57, "best": False},
        {"model": "Logistic Regression", "param": "C", "value": 10, "mean_f1": 91.13, "best": True},
        {"model": "Multinomial Naive Bayes", "param": "alpha", "value": 0.1, "mean_f1": 92.02, "best": True},
        {"model": "Multinomial Naive Bayes", "param": "alpha", "value": 0.5, "mean_f1": 90.65, "best": False},
        {"model": "Multinomial Naive Bayes", "param": "alpha", "value": 1, "mean_f1": 87.01, "best": False},
    ],
    "test_results": [
        {"model": "Always ham", "accuracy": 87.72, "precision": 0.0, "recall": 0.0, "f1": 0.0,
         "tn": 900, "fp": 0, "fn": 126, "tp": 0, "selected": False},
        {"model": "Logistic Regression", "accuracy": 96.98, "precision": 93.58, "recall": 80.95,
         "f1": 86.81, "tn": 893, "fp": 7, "fn": 24, "tp": 102, "selected": False},
        {"model": "Multinomial Naive Bayes", "accuracy": 97.95, "precision": 96.46, "recall": 86.51,
         "f1": 91.21, "tn": 896, "fp": 4, "fn": 17, "tp": 109, "selected": True},
    ],
}


def pct(x: float) -> float:
    return round(100 * float(x), 2)


def mask_numbers(text: str) -> str:
    """Anonymise phone numbers / long codes in displayed examples."""
    return re.sub(r"\d{5,}", lambda m: m.group(0)[:2] + "•" * (len(m.group(0)) - 2), text)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(HERE.parent / "spam.csv"))
    args = ap.parse_args()

    df = pd.read_csv(args.data, encoding="latin-1")
    assert {"v1", "v2"}.issubset(df.columns), "Expected v1 (label) and v2 (text)."

    # ---- Section 3: EDA on the raw file --------------------------------------
    df_eda = df[["v1", "v2"]].rename(columns={"v1": "label", "v2": "text"}).dropna()
    df_eda["char_len"] = df_eda["text"].str.len()
    df_eda["word_len"] = df_eda["text"].str.split().str.len()
    raw_counts = df_eda["label"].value_counts()
    exact_dupes = int(df_eda.duplicated(["label", "text"]).sum())

    length_stats = {}
    bins = list(range(0, 260, 20))  # 0-19, 20-39, ... 240-259, then 260+
    histogram = []
    for lo in bins:
        hi = lo + 20
        row = {"bin": f"{lo}–{hi - 1}" if lo < 240 else "240+", "lo": lo}
        for k in ["ham", "spam"]:
            s = df_eda.loc[df_eda.label == k, "char_len"]
            n = ((s >= lo) & (s < hi)).sum() if lo < 240 else (s >= lo).sum()
            row[k] = pct(n / len(s))
        histogram.append(row)
    for k in ["ham", "spam"]:
        s = df_eda.loc[df_eda.label == k]
        q = s["char_len"].quantile([0.25, 0.5, 0.75]).tolist()
        length_stats[k] = {
            "median_chars": float(s["char_len"].median()),
            "median_words": float(s["word_len"].median()),
            "mean_chars": round(float(s["char_len"].mean()), 1),
            "q1_chars": float(q[0]), "q3_chars": float(q[2]),
        }

    # ---- Section 4.1: cleaning ----------------------------------------------
    df_clean = df[["v1", "v2"]].rename(columns={"v1": "label", "v2": "text"})
    df_clean = df_clean.dropna().drop_duplicates().copy()
    df_clean["target"] = df_clean["label"].map({"ham": 0, "spam": 1})
    assert df_clean["target"].notna().all(), "Unexpected label."
    after_dupes = len(df_clean)
    df_clean["clean_text"] = df_clean["text"].map(preprocess_text)
    df_clean = df_clean.loc[df_clean.clean_text.ne("")]
    n_labels = df_clean.groupby("clean_text")["target"].transform("nunique")
    df_clean = (df_clean.loc[n_labels.eq(1)].drop_duplicates("clean_text")
                .reset_index(drop=True))
    assert df_clean.clean_text.is_unique
    clean_counts = df_clean["label"].value_counts()

    # ---- Section 4.2: split --------------------------------------------------
    X_train, X_test, y_train, y_test = train_test_split(
        df_clean["clean_text"], df_clean["target"], test_size=0.20,
        stratify=df_clean["target"], random_state=42)
    assert set(X_train).isdisjoint(X_test)

    # ---- Sections 5–6: TF-IDF + grid search ----------------------------------
    vectorizer = TfidfVectorizer(stop_words="english", max_features=3000)
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    models = {
        "Logistic Regression": (LogisticRegression(max_iter=1000), {"model__C": [1, 3, 10]}),
        "Multinomial Naive Bayes": (MultinomialNB(), {"model__alpha": [0.1, 0.5, 1]}),
    }
    searches, tuning = {}, []
    for name, (clf, grid) in models.items():
        pipe = Pipeline([("words", clone(vectorizer)), ("model", clf)])
        search = GridSearchCV(pipe, grid, cv=folds, scoring="f1", refit=True)
        search.fit(X_train, y_train)
        searches[name] = search
        for params, mean, std in zip(search.cv_results_["params"],
                                     search.cv_results_["mean_test_score"],
                                     search.cv_results_["std_test_score"]):
            key, value = next(iter(params.items()))
            tuning.append({"model": name, "param": key.split("__")[-1], "value": value,
                           "mean_f1": pct(mean), "std_f1": pct(std),
                           "best": params == search.best_params_})
        print(f"{name}: best {search.best_params_} mean F1 {search.best_score_:.4f}")
    winner = max(searches, key=lambda n: searches[n].best_score_)

    # ---- Section 7: held-out evaluation --------------------------------------
    preds = {"Always ham": np.zeros(len(y_test), dtype=int)}
    preds.update({n: s.predict(X_test) for n, s in searches.items()})
    results = []
    for name, p in preds.items():
        tn, fp, fn, tp = confusion_matrix(y_test, p, labels=[0, 1]).ravel()
        results.append({
            "model": name,
            "accuracy": pct(accuracy_score(y_test, p)),
            "precision": pct(precision_score(y_test, p, zero_division=0)),
            "recall": pct(recall_score(y_test, p)),
            "f1": pct(f1_score(y_test, p, zero_division=0)),
            "tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp),
            "selected": name == winner,
        })
        print(f"{name:26s} acc {results[-1]['accuracy']:6.2f}  P {results[-1]['precision']:6.2f}"
              f"  R {results[-1]['recall']:6.2f}  F1 {results[-1]['f1']:6.2f}  FP {fp} FN {fn}")

    # Guard: the website must show the notebook's experiment, not a drifted one.
    nb = next(r for r in results if r["model"] == "Multinomial Naive Bayes")
    lr = next(r for r in results if r["model"] == "Logistic Regression")
    assert winner == "Multinomial Naive Bayes", winner
    assert len(df) == EXPECTED["raw_rows"] and len(df_clean) == EXPECTED["clean_rows"]
    assert len(X_train) == EXPECTED["train"] and len(X_test) == EXPECTED["test"]
    assert [[nb["tn"], nb["fp"]], [nb["fn"], nb["tp"]]] == EXPECTED["nb_cm"], nb
    rep_nb = next(r for r in REPORTED["test_results"] if r["model"] == winner)
    assert all(nb[k] == rep_nb[k] for k in ["accuracy", "precision", "recall", "f1"]), nb
    drift = [r["model"] for r in results
             if r != next(x for x in REPORTED["test_results"] if x["model"] == r["model"])]
    if drift:
        print("NOTE: local re-run differs from the notebook for:", drift,
              "(numerical environment). The selected model matches exactly.")

    # ---- Interpretability: NB log-likelihood ratios --------------------------
    sel = searches[winner].best_estimator_
    tfidf, nbm = sel.named_steps["words"], sel.named_steps["model"]
    names = tfidf.get_feature_names_out()
    llr = nbm.feature_log_prob_[1] - nbm.feature_log_prob_[0]
    order = np.argsort(llr)
    top_terms = {
        "spam": [{"term": names[i], "llr": round(float(llr[i]), 3)} for i in order[::-1][:12]],
        "ham": [{"term": names[i], "llr": round(float(llr[i]), 3)} for i in order[:12]],
    }

    # ---- Example messages (raw text, numbers masked) -------------------------
    review = pd.DataFrame({"text": df_clean.loc[X_test.index, "text"],
                           "actual": y_test.map({0: "ham", 1: "spam"}),
                           "predicted": pd.Series(preds[winner], index=X_test.index)
                           .map({0: "ham", 1: "spam"})})
    errors = {
        "false_alerts": [mask_numbers(t) for t in
                         review.query("actual=='ham' and predicted=='spam'").text.tolist()],
        "missed_spam": [mask_numbers(t) for t in
                        review.query("actual=='spam' and predicted=='ham'").text.head(6).tolist()],
    }
    samples = []
    for label, n in [("ham", 4), ("spam", 4)]:
        pool = df_clean[(df_clean.label == label) & df_clean.text.str.len().between(25, 150)]
        for t in pool.sample(n, random_state=7).text:
            samples.append({"label": label, "text": mask_numbers(t)})

    experiment = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sklearn_version": sklearn.__version__,
        "selected_model": winner,
        "dataset": {
            "raw_total": int(len(df)),
            "raw_ham": int(raw_counts["ham"]), "raw_spam": int(raw_counts["spam"]),
            "raw_ham_pct": pct(raw_counts["ham"] / len(df_eda)),
            "raw_spam_pct": pct(raw_counts["spam"] / len(df_eda)),
            "exact_duplicates": exact_dupes,
            "after_exact_dedup": int(after_dupes),
            "clean_total": int(len(df_clean)),
            "clean_ham": int(clean_counts["ham"]), "clean_spam": int(clean_counts["spam"]),
            "removed_total": int(len(df) - len(df_clean)),
            "train_total": int(len(X_train)), "test_total": int(len(X_test)),
            "train_ham": int((y_train == 0).sum()), "train_spam": int((y_train == 1).sum()),
            "test_ham": int((y_test == 0).sum()), "test_spam": int((y_test == 1).sum()),
            "length": length_stats, "length_histogram": histogram,
        },
        "features": {"vectorizer": "TF-IDF", "max_features": 3000, "stop_words": "english",
                     "vocabulary_size": int(len(names)), "idf": "smoothed", "norm": "l2"},
        "reported": REPORTED,
        "reproduced_differs_for": drift,
        "cv": {"folds": 5, "scoring": "spam F1", "tuning": tuning,
               "best": {n: {"params": {k.split('__')[-1]: v for k, v in s.best_params_.items()},
                            "mean_f1": pct(s.best_score_)} for n, s in searches.items()}},
        "test_results": results,  # local re-run
        "top_terms": top_terms,
        "errors": errors,
        "samples": samples,
    }

    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump(sel, MODEL_DIR / "selected_pipeline.joblib")
    joblib.dump(searches["Logistic Regression"].best_estimator_, MODEL_DIR / "lr_pipeline.joblib")
    (MODEL_DIR / "experiment.json").write_text(json.dumps(experiment, indent=2), encoding="utf-8")
    FRONTEND_DATA.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(MODEL_DIR / "experiment.json", FRONTEND_DATA)
    print(f"Selected: {winner}. Saved pipelines and experiment.json to {MODEL_DIR}")


if __name__ == "__main__":
    main()
