"use client";

import { motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { ApiError, MAX_CHARS, predict, type PredictResponse, type PredictSuccess } from "@/lib/api";
import { useModelStatus } from "./Providers";

const SAMPLES = [
  { tag: "Everyday", text: "Are we still meeting at the library after class? I'll bring the notes." },
  { tag: "Prize claim", text: "Congratulations! You have won a £1000 cash prize. Call 09061701461 now to claim your reward before it expires." },
  { tag: "Ambiguous", text: "When you get free, call me" },
  { tag: "Subscription", text: "URGENT: your mobile number has been selected for a free ringtone. Txt STOP to 85023 to opt out." },
  { tag: "Unknown words", text: "Zxqv blorptastic quiddle!!!" },
];

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "result"; data: PredictResponse; message: string }
  | { kind: "error"; error: string; type: "validation" | "unavailable" };

const pct = (p: number) => {
  const v = p * 100;
  if (v > 99.99) return ">99.99%";
  if (v < 0.01) return "<0.01%";
  return `${v.toFixed(2)}%`;
};

export function Studio() {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const ctrl = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const { status, recheck } = useModelStatus();
  const inputId = useId();
  const over = text.length > MAX_CHARS;

  useEffect(() => () => ctrl.current?.abort(), []);

  async function analyze() {
    if (!text.trim()) {
      setState({ kind: "error", error: "Message is empty. Type or paste an SMS to analyse.", type: "validation" });
      return;
    }
    if (over) {
      setState({ kind: "error", error: `Message is longer than ${MAX_CHARS} characters.`, type: "validation" });
      return;
    }
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setState({ kind: "loading" });
    const started = performance.now();
    try {
      const data = await predict(text, ctrl.current.signal);
      // Keep the scan visible briefly so the state change is perceivable.
      const wait = Math.max(0, 650 - (performance.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      setState({ kind: "result", data, message: text });
      if (status !== "online") recheck();
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      const err = e as ApiError;
      setState({ kind: "error", error: err.message, type: err.kind ?? "unavailable" });
      if (err.kind === "unavailable") recheck();
    }
    if (window.innerWidth < 1024) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="grid lg:grid-cols-12">
        {/* ---------------- Input ---------------- */}
        <div className="border-b border-line p-5 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r">
          <div className="mb-5 flex items-center justify-between">
            <label htmlFor={inputId} className="eyebrow">
              Input · SMS message
            </label>
            <span className="font-mono text-[11px] text-fg-3">Ctrl + Enter to analyse</span>
          </div>

          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Sample messages">
            {SAMPLES.map((s) => (
              <button
                key={s.tag}
                onClick={() => {
                  setText(s.text);
                  setState({ kind: "idle" });
                }}
                className="rounded-full border border-line px-3 py-1.5 text-[12.5px] text-fg-2 transition-colors hover:border-line-2 hover:bg-white/[0.04] hover:text-fg"
              >
                {s.tag}
              </button>
            ))}
          </div>

          <div className={`relative overflow-hidden rounded-2xl border bg-bg-2 transition-colors ${over ? "border-spam/60" : "border-line focus-within:border-line-2"}`}>
            <textarea
              id={inputId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  analyze();
                }
              }}
              rows={8}
              placeholder="Paste or type an SMS… e.g. “WINNER!! Claim your free prize now”"
              aria-describedby={`${inputId}-count`}
              className="block w-full resize-none bg-transparent p-5 text-[17px] leading-relaxed text-fg placeholder:text-fg-3 focus:outline-none"
            />
            <div className="flex items-center justify-between border-t border-line px-5 py-3">
              <span id={`${inputId}-count`} className={`font-mono text-[11.5px] ${over ? "text-spam" : "text-fg-3"}`} aria-live="polite">
                {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
                {text.trim() && ` · ${text.trim().split(/\s+/).length} words`}
              </span>
              <button
                onClick={() => {
                  setText("");
                  setState({ kind: "idle" });
                }}
                disabled={!text}
                className="rounded-full px-3 py-1 font-mono text-[11.5px] uppercase tracking-[0.1em] text-fg-2 transition-colors hover:text-fg disabled:opacity-30"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={analyze}
              disabled={state.kind === "loading"}
              className="group inline-flex items-center justify-center gap-3 rounded-full bg-fg px-7 py-3.5 text-[15px] font-medium text-bg transition-all hover:bg-ham disabled:cursor-wait disabled:opacity-70"
            >
              {state.kind === "loading" ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-bg/30 border-t-bg" />
                  Analysing…
                </>
              ) : (
                <>
                  Analyze Message
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </>
              )}
            </button>
            <p className="max-w-xs text-[12.5px] leading-snug text-fg-3">
              Machine-learning predictions are not guarantees. Always exercise caution when interacting with suspicious
              messages.
            </p>
          </div>
        </div>

        {/* ---------------- Output ---------------- */}
        <div ref={resultRef} className="relative min-h-[460px] bg-bg-2/60 p-5 sm:p-8 lg:col-span-5" aria-live="polite" aria-busy={state.kind === "loading"}>
          <div className="eyebrow mb-5 flex items-center justify-between">
            <span>Output · classification</span>
            <span className="text-fg-3">Multinomial NB</span>
          </div>
          <>
            {state.kind === "idle" && <Idle key="idle" offline={status === "offline"} />}
            {state.kind === "loading" && <Loading key="loading" />}
            {state.kind === "error" && <ErrorView key="err" error={state.error} type={state.type} />}
            {state.kind === "result" && state.data.status === "no_known_terms" && (
              <NoTerms key={`nt-${state.message}`} detail={state.data.detail} cleaned={state.data.cleaned_text} />
            )}
            {state.kind === "result" && state.data.status === "success" && (
              <Result key={`r-${state.message}`} data={state.data} />
            )}
          </>
        </div>
      </div>
    </div>
  );
}

const panel = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
};

function Idle({ offline }: { offline: boolean }) {
  return (
    <motion.div {...panel} className="flex h-full flex-col">
      <div className="relative mx-auto my-6 flex h-36 w-36 items-center justify-center">
        <svg viewBox="0 0 144 144" className="absolute inset-0" aria-hidden>
          <circle cx="72" cy="72" r="70" fill="none" stroke="rgba(255,255,255,.08)" />
          <circle cx="72" cy="72" r="52" fill="none" stroke="rgba(255,255,255,.08)" strokeDasharray="2 6" />
          <circle cx="72" cy="72" r="34" fill="none" stroke="rgba(255,255,255,.12)" />
        </svg>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">Awaiting SMS</span>
      </div>
      {offline ? (
        <p className="rounded-xl border border-spam/30 bg-spam/[0.06] p-4 text-[13.5px] leading-relaxed text-spam">
          Classification is currently unavailable: the prediction service is offline. Start the FastAPI backend to
          enable live detection.
        </p>
      ) : (
        <ol className="space-y-3 text-[13.5px] text-fg-2">
          {[
            "Your text is cleaned exactly as it was during training.",
            "TF-IDF maps it onto the 3,000-term vocabulary.",
            "The fitted Naive Bayes model returns ham or spam.",
          ].map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-mono text-fg-3">0{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      )}
    </motion.div>
  );
}

function Loading() {
  const steps = ["Cleaning text", "Vectorising (TF-IDF)", "Scoring with Naive Bayes"];
  return (
    <motion.div {...panel} className="scan-sweep relative overflow-hidden rounded-2xl border border-line p-6" role="status">
      <span className="sr-only">Classifying message</span>
      <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
        <span className="pulse-ring absolute inset-0 rounded-full border border-ham/50" />
        <svg className="absolute inset-0 animate-[spin_1.2s_linear_infinite]" viewBox="0 0 96 96" aria-hidden>
          <circle cx="48" cy="48" r="44" fill="none" stroke="rgba(255,255,255,.1)" />
          <path d="M48 4 A44 44 0 0 1 92 48" fill="none" stroke="#a6f36a" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="h-2.5 w-2.5 rounded-full bg-ham" />
      </div>
      <ul className="space-y-2.5">
        {steps.map((s, i) => (
          <motion.li
            key={s}
            initial={{ opacity: 0.2 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.18 }}
            className="flex items-center justify-between font-mono text-[12px] text-fg-2"
          >
            {s}
            <span className="text-ham">●</span>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

function ErrorView({ error, type }: { error: string; type: "validation" | "unavailable" }) {
  return (
    <motion.div {...panel} role="alert" className="rounded-2xl border border-spam/30 bg-spam/[0.05] p-6">
      <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-spam">
        {type === "unavailable" ? "Classification unavailable" : "Check your input"}
      </div>
      <p className="text-[15px] leading-relaxed text-fg">{error}</p>
      {type === "unavailable" && (
        <p className="mt-4 text-[13px] leading-relaxed text-fg-2">
          No result is shown because no prediction was made. Start the API with{" "}
          <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px]">uvicorn app:app --port 8000</code>{" "}
          in the <code className="font-mono text-[12px]">backend</code> folder.
        </p>
      )}
    </motion.div>
  );
}

function NoTerms({ detail, cleaned }: { detail: string; cleaned: string }) {
  return (
    <motion.div {...panel} className="rounded-2xl border border-line p-6">
      <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-2">No usable text</div>
      <p className="text-[15px] leading-relaxed text-fg">{detail}</p>
      <dl className="mt-5 border-t border-line pt-4 font-mono text-[12px] text-fg-2">
        <dt className="text-fg-3">Cleaned text</dt>
        <dd className="mt-1 break-words text-fg">{cleaned || "— (nothing left after cleaning)"}</dd>
      </dl>
      <p className="mt-4 text-[12.5px] text-fg-3">The model is not asked to guess when it has no evidence.</p>
    </motion.div>
  );
}

function Result({ data }: { data: PredictSuccess }) {
  const spam = data.prediction === "spam";
  const color = spam ? "var(--spam)" : "var(--ham)";
  const pSpam = data.probability.spam;
  const toward = data.terms.filter((t) => (spam ? t.contribution > 0 : t.contribution < 0)).slice(0, 3);
  const maxAbs = Math.max(0.01, ...data.terms.map((t) => Math.abs(t.contribution)));
  const shown = data.terms.slice(0, 8);

  return (
    <motion.div {...panel} className="space-y-6">
      {/* Verdict */}
      <div className="flex items-center gap-5">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <span className="pulse-ring absolute inset-0 rounded-full" style={{ border: `1px solid ${color}` }} />
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.6 }}
            className="flex h-12 w-12 items-center justify-center rounded-full"
            style={{ background: color }}
          >
            {spam ? (
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><path d="M10 4v7M10 14.5v.5" stroke="#101318" strokeWidth="2.4" strokeLinecap="round" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><path d="M5 10.5l3.2 3L15 6.5" stroke="#101318" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            )}
          </motion.span>
        </div>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-3">Prediction · {data.prediction}</div>
          <div className="text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-tight" style={{ color }}>
            {spam ? "POTENTIAL SPAM" : "LEGITIMATE MESSAGE"}
          </div>
        </div>
      </div>

      <p className="text-[14.5px] leading-relaxed text-fg-2">
        The model classified this SMS as <span className="text-fg">{data.prediction}</span>.{" "}
        {toward.length > 0 ? (
          <>
            The words that pushed it most toward {data.prediction} were{" "}
            {toward.map((t, i) => (
              <span key={t.term}>
                <span className="font-mono text-fg">“{t.term}”</span>
                {i < toward.length - 2 ? ", " : i === toward.length - 2 ? " and " : ""}
              </span>
            ))}
            .
          </>
        ) : (
          <>No single word dominated; the class prior and weak signals decided it.</>
        )}
      </p>

      {/* Probability */}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-[13px] text-fg-2">Model probability of spam</span>
          <span className="font-mono text-[15px]" style={{ color }}>{pct(pSpam)}</span>
        </div>
        <div className="relative h-2 overflow-hidden rounded-full bg-white/[0.06]" role="img" aria-label={`Spam probability ${pct(pSpam)}`}>
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ background: color }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(1, pSpam * 100)}%` }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
          <span className="absolute inset-y-0 left-1/2 w-px bg-fg/40" />
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-fg-3">
          From the fitted model&apos;s <code className="font-mono">predict_proba</code>. Naive Bayes probabilities are
          often extreme; treat them as a score, not a calibrated confidence.
        </p>
      </div>

      {/* Evidence */}
      {shown.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between text-[12px]">
            <span className="text-ham">← toward ham</span>
            <span className="eyebrow !text-[10px]">Word evidence</span>
            <span className="text-spam">toward spam →</span>
          </div>
          <ul className="space-y-1.5">
            {shown.map((t, i) => {
              const w = (Math.abs(t.contribution) / maxAbs) * 50;
              const pos = t.contribution > 0;
              return (
                <li key={t.term} className="grid grid-cols-[1fr_88px_1fr] items-center gap-2">
                  <div className="flex justify-end">
                    {!pos && (
                      <motion.span initial={{ width: 0 }} animate={{ width: `${w * 2}%` }} transition={{ delay: 0.1 + i * 0.04, duration: 0.6 }} className="h-2 rounded-full bg-ham" />
                    )}
                  </div>
                  <span className="truncate text-center font-mono text-[12px] text-fg" title={`TF-IDF ${t.tfidf} × weight ${t.weight}`}>{t.term}</span>
                  <div>
                    {pos && (
                      <motion.span initial={{ width: 0 }} animate={{ width: `${w * 2}%` }} transition={{ delay: 0.1 + i * 0.04, duration: 0.6 }} className="block h-2 rounded-full bg-spam" />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[11.5px] leading-snug text-fg-3">
            Bar = TF-IDF value × the model&apos;s log-likelihood ratio for that word. Together with the class prior they
            sum to the log-odds ({data.log_odds > 0 ? "+" : ""}{data.log_odds.toFixed(2)}).
          </p>
        </div>
      )}

      <dl className="grid grid-cols-3 gap-3 border-t border-line pt-4 font-mono text-[11.5px]">
        <div>
          <dt className="text-fg-3">Known terms</dt>
          <dd className="mt-1 text-fg">{data.tokens_known} / {data.tokens_total} words</dd>
        </div>
        <div>
          <dt className="text-fg-3">Log. Regression</dt>
          <dd className={`mt-1 ${data.comparison.prediction === "spam" ? "text-spam" : "text-ham"}`}>
            {data.comparison.prediction}
          </dd>
        </div>
        <div>
          <dt className="text-fg-3">Latency</dt>
          <dd className="mt-1 text-fg">{data.latency_ms.toFixed(1)} ms</dd>
        </div>
      </dl>
      <details className="group text-[12px] text-fg-2">
        <summary className="cursor-pointer list-none font-mono uppercase tracking-[0.1em] text-fg-3 hover:text-fg">
          <span className="inline-block transition-transform group-open:rotate-90">›</span> Cleaned input the model saw
        </summary>
        <p className="mt-2 break-words rounded-lg bg-white/[0.04] p-3 font-mono text-fg">{data.cleaned_text}</p>
      </details>
    </motion.div>
  );
}
