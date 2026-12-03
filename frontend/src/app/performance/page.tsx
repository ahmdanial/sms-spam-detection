import type { Metadata } from "next";
import {
  ConfusionMatrix,
  ErrorCounts,
  ModelComparison,
  PrecisionRecall,
  TuningChart,
} from "@/components/charts/PerformanceCharts";
import { Container, Counter, PageHero, Pill, Reveal, SectionHead } from "@/components/ui";
import { baseline, experiment, lr, nb, results } from "@/lib/experiment";

export const metadata: Metadata = { title: "Model Performance" };

const METRICS = [
  { v: nb.accuracy, l: "Accuracy", q: "Share of all 1,026 test messages labelled correctly.", f: `${nb.tn + nb.tp} / 1,026` },
  { v: nb.precision, l: "Precision", q: "Of the messages flagged as spam, how many really were?", f: `${nb.tp} / ${nb.tp + nb.fp}` },
  { v: nb.recall, l: "Recall", q: "Of all actual spam, how much did we catch?", f: `${nb.tp} / ${nb.tp + nb.fn}` },
  { v: nb.f1, l: "F1-score", q: "Harmonic mean of precision and recall. The selection criterion.", f: "2PR / (P + R)" },
];

export default function PerformancePage() {
  const rerunLr = experiment.test_results.find((r) => r.model === "Logistic Regression")!;
  return (
    <>
      <PageHero
        eyebrow="Model performance dashboard · held-out test set"
        title={
          <>
            The evidence behind
            <br />
            <span className="text-fg-2">every verdict.</span>
          </>
        }
        lede="All figures come from 1,026 messages that were set aside before any vocabulary or weights were learned. Spam is the positive class. These are historical evaluation results, kept separate from the live predictions in the studio."
      />

      <Container className="pt-16 md:pt-24">
        {/* Selected model banner */}
        <Reveal>
          <div className="card flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex items-center gap-4">
              <span className="relative flex h-3 w-3">
                <span className="pulse-ring absolute inset-0 rounded-full bg-ham" />
                <span className="relative h-3 w-3 rounded-full bg-ham" />
              </span>
              <div>
                <div className="eyebrow mb-1">Selected model</div>
                <div className="text-[clamp(1.4rem,3vw,2rem)] font-semibold tracking-tight">Multinomial Naive Bayes</div>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-6 font-mono text-[12px] md:gap-10">
              <div><dt className="text-fg-3">Smoothing</dt><dd className="mt-1 text-fg">α = 0.1</dd></div>
              <div><dt className="text-fg-3">Mean CV F1</dt><dd className="mt-1 text-fg">92.02%</dd></div>
              <div><dt className="text-fg-3">Features</dt><dd className="mt-1 text-fg">TF-IDF 3,000</dd></div>
            </dl>
          </div>
        </Reveal>

        {/* Metric cards */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((m, i) => (
            <Reveal key={m.l} delay={i * 0.06}>
              <div className="card-quiet group h-full p-6 transition-colors hover:border-ham/40">
                <div className="flex items-center justify-between">
                  <span className="eyebrow">{m.l}</span>
                  <span className="font-mono text-[10.5px] text-fg-3">{m.f}</span>
                </div>
                <div className="mt-8 font-mono text-[clamp(2.5rem,5vw,3.5rem)] leading-none tracking-tight transition-colors group-hover:text-ham">
                  <Counter value={m.v} decimals={2} suffix="%" />
                </div>
                <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-ham" style={{ width: `${m.v}%` }} />
                </div>
                <p className="mt-4 text-[13px] leading-snug text-fg-2">{m.q}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Confusion + PR */}
        <section className="mt-28 md:mt-36" aria-labelledby="cm-title">
          <SectionHead
            index="A"
            eyebrow="Where the errors fall"
            id="cm-title"
            title={<>Four outcomes,<br /><span className="text-fg-2">two kinds of mistake.</span></>}
            lede={`The selected model passed ${nb.tn} legitimate messages and caught ${nb.tp} spam. It raised ${nb.fp} false alerts and let ${nb.fn} spam through: a spam flag was usually right, but a "ham" verdict is not a guarantee.`}
          />
          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12 [&>*]:min-w-0">
            <Reveal className="lg:col-span-7">
              <div className="card h-full p-6 md:p-8">
                <div className="eyebrow mb-6">Confusion matrix · heatmap</div>
                <ConfusionMatrix />
              </div>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="card h-full p-6 md:p-8">
                <div className="eyebrow mb-2">Precision vs recall</div>
                <p className="mb-4 text-[13px] text-fg-2">Up and to the right is better. Dashed curves join points of equal F1.</p>
                <PrecisionRecall />
                <p className="mt-2 text-[12px] leading-snug text-fg-3">
                  Always-ham baseline sits off-chart at 0% recall (precision undefined, reported as 0).
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Model comparison */}
        <section className="mt-28 md:mt-36" aria-labelledby="cmp-title">
          <SectionHead
            index="B"
            eyebrow="Model comparison"
            id="cmp-title"
            title={<>Same data, same features,<br /><span className="text-fg-2">different learners.</span></>}
            lede={`Naive Bayes achieved ${nb.f1}% spam F1 versus ${lr.f1}% for Logistic Regression: ${lr.fn - nb.fn} more spam caught and ${lr.fp - nb.fp} fewer false alerts. The always-ham baseline is ${baseline.accuracy}% accurate yet catches nothing.`}
          />
          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12 [&>*]:min-w-0">
            <Reveal className="lg:col-span-8">
              <div className="card h-full p-6 md:p-8">
                <div className="eyebrow mb-6">Test metrics by model</div>
                <ModelComparison />
              </div>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-4">
              <div className="card h-full p-6 md:p-8">
                <div className="eyebrow mb-6">Mistakes in counts</div>
                <ErrorCounts />
              </div>
            </Reveal>
          </div>

          {/* Accessible table */}
          <Reveal className="mt-4">
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[13.5px]">
                <caption className="sr-only">Held-out test results for each model</caption>
                <thead>
                  <tr className="border-b border-line font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
                    <th scope="col" className="px-6 py-4 font-normal">Model</th>
                    {["Accuracy", "Precision", "Recall", "F1", "False alerts", "Missed spam"].map((h) => (
                      <th key={h} scope="col" className="px-4 py-4 text-right font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {[...results].reverse().map((r) => (
                    <tr key={r.model} className={`border-b border-line last:border-0 ${r.selected ? "bg-ham/[0.05]" : ""}`}>
                      <th scope="row" className="px-6 py-4 font-sans font-normal">
                        <span className="flex items-center gap-3">
                          {r.model}
                          {r.selected && <Pill tone="ham">Selected</Pill>}
                        </span>
                      </th>
                      <td className="px-4 py-4 text-right">{r.accuracy.toFixed(2)}%</td>
                      <td className="px-4 py-4 text-right">{r.precision.toFixed(2)}%</td>
                      <td className="px-4 py-4 text-right">{r.recall.toFixed(2)}%</td>
                      <td className={`px-4 py-4 text-right ${r.selected ? "text-ham" : ""}`}>{r.f1.toFixed(2)}%</td>
                      <td className="px-4 py-4 text-right">{r.fp}</td>
                      <td className="px-4 py-4 text-right">{r.fn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </section>

        {/* CV tuning */}
        <section className="mt-28 md:mt-36" aria-labelledby="cv-title">
          <div className="grid gap-4 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="eyebrow mb-5 flex items-center gap-3"><span className="text-ham">C</span><span className="h-px w-8 bg-line-2" />Model selection</div>
              <h2 id="cv-title" className="display text-[clamp(2.2rem,5vw,4rem)]">Chosen before the test set was opened.</h2>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-fg-2">
                Three settings per classifier were compared across five stratified folds of the 4,100 training messages.
                Vectorisation was refitted inside every fold. The family winner with the higher mean spam F1,
                Naive Bayes with α = 0.1, was selected before final testing.
              </p>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="card p-6 md:p-8">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="eyebrow">Mean 5-fold CV spam F1</span>
                  <span className="flex gap-4 text-[12px] text-fg-2">
                    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-ham" />NB (α)</span>
                    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-lr" />LR (C)</span>
                  </span>
                </div>
                <TuningChart />
                <p className="mt-3 text-[12px] text-fg-3">Solid bars mark the best setting in each family.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Errors */}
        <section className="mt-28 md:mt-36" aria-labelledby="err-title">
          <SectionHead
            index="D"
            eyebrow="Error analysis"
            id="err-title"
            title={<>What the selected model<br /><span className="text-fg-2">got wrong.</span></>}
            lede="A bag-of-words model loses context. “Free” can describe a prize or a friend's afternoon. These examples suggest hypotheses about the errors; they do not establish the cause of every mistake."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {[
              { t: `All ${experiment.errors.false_alerts.length} false alerts`, s: "Legitimate, flagged as spam", items: experiment.errors.false_alerts, tone: "ham" as const },
              { t: `${experiment.errors.missed_spam.length} of ${nb.fn} missed spam`, s: "Spam, passed as legitimate", items: experiment.errors.missed_spam, tone: "spam" as const },
            ].map((g, gi) => (
              <Reveal key={g.t} delay={gi * 0.08}>
                <div className="card h-full p-6 md:p-8">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[16px] font-medium">{g.t}</span>
                    <Pill tone={g.tone}>actual {g.tone}</Pill>
                  </div>
                  <p className="mb-6 text-[13px] text-fg-2">{g.s}</p>
                  <ul className="space-y-2.5">
                    {g.items.map((m) => (
                      <li key={m} className="rounded-xl border border-line bg-bg-2 px-4 py-3 text-[13.5px] leading-snug text-fg/90">{m}</li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-4">
            <p className="card-quiet p-5 text-[12.5px] leading-relaxed text-fg-2">
              <span className="text-fg">Reproducibility note.</span> Figures above are those reported in the project
              notebook. Retraining locally with scikit-learn {experiment.sklearn_version} reproduces the selected Naive
              Bayes model exactly (same confusion matrix). Logistic Regression differs by one message ({rerunLr.fn} missed
              spam instead of {lr.fn}), a small numerical difference between computing environments that does not change
              the model ranking. Long phone numbers in examples are partially masked.
            </p>
          </Reveal>
        </section>
      </Container>
    </>
  );
}
