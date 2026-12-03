"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, predict, type PredictResponse } from "@/lib/api";

const STAGES = [
  {
    n: "01",
    t: "SMS Input",
    s: "A user enters a message.",
    body: "The system receives raw text, exactly as typed: capital letters, punctuation, emoji and all. Nothing about the sender or phone number is used, only the words.",
  },
  {
    n: "02",
    t: "Text Preprocessing",
    s: "Lowercase, strip punctuation, normalise spaces.",
    body: "Everything is lowercased, punctuation and non-ASCII characters become spaces, and repeated spaces collapse into one. “FREE!!!” and “free” now look identical. The same function runs during training and prediction, so the model always sees text in a consistent form.",
  },
  {
    n: "03",
    t: "TF-IDF Vectorisation",
    s: "Words become numbers.",
    body: "The message becomes a list of 3,000 numbers, one per vocabulary word learned from training messages. A word scores higher when it appears in this SMS but is rare across the collection. Common English stop words are dropped and unknown words are ignored. Most of the 3,000 numbers are zero.",
  },
  {
    n: "04",
    t: "Naive Bayes Classification",
    s: "Weigh the evidence for each class.",
    body: "Multinomial Naive Bayes starts from how common spam is (the prior), then adds evidence from each word: how much more likely that word is in spam than in ham. It treats words as independent clues, which is simple, fast and surprisingly effective for short text.",
  },
  {
    n: "05",
    t: "Prediction",
    s: "Return HAM or SPAM.",
    body: "If the combined evidence favours spam, the message is flagged as potential spam; otherwise it is treated as legitimate. The result is a probability-like score, not a guarantee. On the held-out test set this model caught 109 of 126 spam messages.",
  },
];

const DEFAULT = "Congratulations!! You've WON a FREE cash prize. Claim now ->";

export function Workflow() {
  const [active, setActive] = useState(0);
  const [msg, setMsg] = useState(DEFAULT);
  const [data, setData] = useState<PredictResponse | null>(null);
  const [submitted, setSubmitted] = useState(DEFAULT);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const reduce = useReducedMotion();
  const timers = useRef<number[]>([]);

  const run = useCallback(
    async (text: string) => {
      timers.current.forEach(clearTimeout);
      setRunning(true);
      setError(null);
      try {
        const res = await predict(text);
        setData(res);
        setSubmitted(text);
        if (reduce) setActive(4);
        else {
          setActive(0);
          timers.current = [1, 2, 3, 4].map((i) => window.setTimeout(() => setActive(i), i * 650));
        }
      } catch (e) {
        setData(null);
        setError((e as ApiError).message ?? "Live values unavailable.");
      } finally {
        setRunning(false);
      }
    },
    [reduce],
  );

  useEffect(() => {
    const first = window.setTimeout(() => run(DEFAULT), 0);
    const t = timers.current;
    return () => {
      clearTimeout(first);
      t.forEach(clearTimeout);
    };
  }, [run]);

  const ok = data?.status === "success" ? data : null;

  return (
    <div>
      {/* Run bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (msg.trim()) run(msg);
        }}
        className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center"
      >
        <label htmlFor="wf-input" className="sr-only">Message to trace through the pipeline</label>
        <input
          id="wf-input"
          value={msg}
          maxLength={1000}
          onChange={(e) => setMsg(e.target.value)}
          className="min-w-0 flex-1 rounded-xl bg-bg-2 px-4 py-3 text-[15px] text-fg placeholder:text-fg-3 focus:outline-none"
          placeholder="Type any SMS to trace it through the pipeline…"
        />
        <button
          type="submit"
          disabled={running || !msg.trim()}
          className="rounded-xl bg-ham px-5 py-3 text-[14px] font-medium text-bg transition-opacity disabled:opacity-50"
        >
          {running ? "Tracing…" : "Trace message →"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-spam/30 bg-spam/[0.05] px-4 py-3 text-[13px] text-spam">
          Live values unavailable: {error} The stage explanations below still apply.
        </p>
      )}

      {/* Nodes */}
      <div className="relative mt-10">
        <svg className="pointer-events-none absolute left-0 right-0 top-[38px] hidden h-px w-full md:block" aria-hidden preserveAspectRatio="none">
          <line x1="10%" x2="90%" y1="0.5" y2="0.5" stroke="rgba(255,255,255,.12)" />
          <motion.line
            x1="10%"
            y1="0.5"
            y2="0.5"
            stroke="#a6f36a"
            initial={false}
            animate={{ x2: `${10 + active * 20}%` }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <ol className="relative grid gap-3 md:grid-cols-5 md:gap-4" role="tablist" aria-label="Pipeline stages">
          {STAGES.map((s, i) => {
            const on = i === active;
            const done = i < active;
            return (
              <li key={s.n} className="flex md:flex-col md:items-center">
                <button
                  role="tab"
                  id={`stage-tab-${i}`}
                  aria-selected={on}
                  aria-controls="stage-panel"
                  onClick={() => {
                    timers.current.forEach(clearTimeout);
                    setActive(i);
                  }}
                  className={`group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors md:flex-col md:items-center md:border-0 md:bg-transparent md:p-0 md:text-center ${
                    on ? "border-ham/40 bg-ham/[0.04]" : "border-line"
                  }`}
                >
                  <span
                    className={`relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full border font-mono text-[15px] transition-all duration-500 ${
                      on ? "border-ham bg-ham text-bg" : done ? "border-ham/60 bg-bg text-ham" : "border-line-2 bg-bg text-fg-2 group-hover:border-fg/40"
                    }`}
                  >
                    {on && <span className="pulse-ring absolute inset-0 rounded-full border border-ham" />}
                    {s.n}
                  </span>
                  <span className="md:mt-5">
                    <span className={`block text-[15px] font-medium ${on ? "text-fg" : "text-fg-2"}`}>{s.t}</span>
                    <span className="mt-1 block text-[12.5px] leading-snug text-fg-3">{s.s}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Panel */}
      <div id="stage-panel" role="tabpanel" aria-labelledby={`stage-tab-${active}`} className="card mt-10 overflow-hidden">
        <motion.div
            key={active}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="grid lg:grid-cols-12"
          >
            <div className="border-b border-line p-6 md:p-10 lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="eyebrow mb-4 text-ham">Stage {STAGES[active].n}</div>
              <h3 className="text-[clamp(1.6rem,3vw,2.25rem)] font-semibold tracking-tight">{STAGES[active].t}</h3>
              <p className="mt-5 text-[15px] leading-relaxed text-fg-2">{STAGES[active].body}</p>
              <div className="mt-8 flex gap-2">
                <button onClick={() => setActive((a) => Math.max(0, a - 1))} disabled={active === 0} className="rounded-full border border-line px-4 py-2 text-[13px] disabled:opacity-30">← Prev</button>
                <button onClick={() => setActive((a) => Math.min(4, a + 1))} disabled={active === 4} className="rounded-full border border-line px-4 py-2 text-[13px] disabled:opacity-30">Next →</button>
              </div>
            </div>
            <div className="bg-bg-2/60 p-6 md:p-10 lg:col-span-7">
              <div className="eyebrow mb-5 flex items-center justify-between">
                <span>Live trace</span>
                <span className="text-fg-3">{data ? "from the API" : "unavailable"}</span>
              </div>
              <StageView stage={active} data={data} ok={ok} raw={submitted} />
            </div>
          </motion.div>
      </div>
    </div>
  );
}

function StageView({ stage, data, ok, raw }: { stage: number; data: PredictResponse | null; ok: Extract<PredictResponse, { status: "success" }> | null; raw: string }) {
  if (!data) return <p className="text-[14px] text-fg-3">Start the FastAPI backend to see real values at each stage.</p>;
  const mono = "rounded-xl border border-line bg-bg p-4 font-mono text-[13.5px] leading-relaxed break-words";

  if (stage === 0)
    return (
      <div>
        <div className={mono}>{raw}</div>
        <p className="mt-3 font-mono text-[11.5px] text-fg-3">{raw.length} characters</p>
      </div>
    );
  if (stage === 1)
    return (
      <div className="space-y-3">
        <div className={`${mono} text-fg-3 line-through decoration-fg-3/40`}>{raw}</div>
        <div className="text-center font-mono text-[12px] text-ham">↓ preprocess_text()</div>
        <div className={`${mono} text-fg`}>{data.cleaned_text || "∅ (empty after cleaning)"}</div>
      </div>
    );
  if (stage === 2) {
    if (!ok) return <p className="text-[14px] text-fg-2">No word in this message is in the 3,000-term vocabulary, so every feature is zero and the model is not asked to guess.</p>;
    return (
      <div>
        <p className="mb-4 font-mono text-[12px] text-fg-2">
          <span className="text-ham">{ok.tokens_known}</span> of 3,000 features are non-zero · {3000 - ok.tokens_known} are 0
        </p>
        <ul className="space-y-2">
          {[...ok.terms].sort((a, b) => b.tfidf - a.tfidf).map((t, i) => (
            <li key={t.term} className="grid grid-cols-[110px_1fr_56px] items-center gap-3">
              <span className="truncate font-mono text-[12.5px]">{t.term}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                <motion.span className="block h-full rounded-full bg-fg/70" initial={{ width: 0 }} animate={{ width: `${t.tfidf * 100}%` }} transition={{ delay: i * 0.04, duration: 0.6 }} />
              </span>
              <span className="text-right font-mono text-[11.5px] text-fg-2">{t.tfidf.toFixed(3)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (stage === 3) {
    if (!ok) return <p className="text-[14px] text-fg-2">No vocabulary evidence: classification is skipped.</p>;
    const max = Math.max(Math.abs(ok.prior_log_odds), ...ok.terms.map((t) => Math.abs(t.contribution)));
    const rows = [{ term: "prior (class balance)", contribution: ok.prior_log_odds }, ...ok.terms];
    return (
      <div>
        <ul className="space-y-1.5">
          {rows.map((t, i) => {
            const w = (Math.abs(t.contribution) / max) * 100;
            const pos = t.contribution > 0;
            return (
              <li key={t.term} className="grid grid-cols-[1fr_120px_1fr] items-center gap-2">
                <div className="flex justify-end">{!pos && <motion.span className="h-2 rounded-full bg-ham" initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ delay: i * 0.04 }} />}</div>
                <span className={`truncate text-center font-mono text-[12px] ${i === 0 ? "text-fg-3" : ""}`}>{t.term}</span>
                <div>{pos && <motion.span className="block h-2 rounded-full bg-spam" initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ delay: i * 0.04 }} />}</div>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 flex items-center justify-between border-t border-line pt-4 font-mono text-[12.5px]">
          <span className="text-fg-2">Sum = log-odds (spam vs ham)</span>
          <span className={ok.log_odds > 0 ? "text-spam" : "text-ham"}>{ok.log_odds > 0 ? "+" : ""}{ok.log_odds.toFixed(3)}</span>
        </div>
      </div>
    );
  }
  // stage 4
  if (!ok) return <p className="text-[15px] text-fg">No usable text: no prediction is returned.</p>;
  const spam = ok.prediction === "spam";
  return (
    <div className="flex flex-col items-start gap-5">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`rounded-2xl px-6 py-5 ${spam ? "bg-spam text-bg" : "bg-ham text-bg"}`}
      >
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] opacity-70">Prediction</div>
        <div className="text-[28px] font-semibold tracking-tight">{spam ? "POTENTIAL SPAM" : "LEGITIMATE MESSAGE"}</div>
      </motion.div>
      <p className="font-mono text-[13px] text-fg-2">
        P(spam) = {(ok.probability.spam * 100).toFixed(2)}% · Logistic Regression agrees:{" "}
        {ok.comparison.prediction === ok.prediction ? "yes" : "no"}
      </p>
    </div>
  );
}
