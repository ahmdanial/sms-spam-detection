// Client for the FastAPI inference service (proxied via next.config rewrites).

export type TermContribution = {
  term: string;
  tfidf: number;
  weight: number;
  contribution: number;
};

export type PredictSuccess = {
  status: "success";
  model: string;
  prediction: "ham" | "spam";
  probability: { ham: number; spam: number };
  log_odds: number;
  prior_log_odds: number;
  terms: TermContribution[];
  comparison: { model: string; prediction: "ham" | "spam"; probability_spam: number };
  cleaned_text: string;
  tokens_known: number;
  tokens_total: number;
  latency_ms: number;
};

export type PredictNoTerms = {
  status: "no_known_terms";
  model: string;
  prediction: null;
  cleaned_text: string;
  tokens_known: number;
  tokens_total: number;
  detail: string;
};

export type PredictResponse = PredictSuccess | PredictNoTerms;

export class ApiError extends Error {
  constructor(
    message: string,
    public kind: "validation" | "unavailable",
  ) {
    super(message);
  }
}

export const MAX_CHARS = 1000;

export async function predict(message: string, signal?: AbortSignal): Promise<PredictResponse> {
  let res: Response;
  try {
    res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("The classification service could not be reached.", "unavailable");
  }
  if (res.status === 422) {
    const body = await res.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : "The message could not be processed.";
    throw new ApiError(detail, "validation");
  }
  if (!res.ok) {
    throw new ApiError(
      res.status === 503
        ? "The model is not loaded on the server. Run backend/train.py, then restart the API."
        : "The classification service is unavailable. Start the FastAPI backend and try again.",
      "unavailable",
    );
  }
  return (await res.json()) as PredictResponse;
}

export async function health(signal?: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch("/api/health", { signal, cache: "no-store" });
    if (!res.ok) return false;
    const body = await res.json();
    return body.status === "ok";
  } catch {
    return false;
  }
}
