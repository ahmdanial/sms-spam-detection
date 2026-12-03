import type { Metadata } from "next";
import { DistributionPanel, LengthHistogram, SampleExplorer, TopTerms } from "@/components/charts/DatasetCharts";
import { Container, Counter, PageHero, Reveal, SectionHead } from "@/components/ui";
import { dataset as d } from "@/lib/experiment";

export const metadata: Metadata = { title: "Dataset Explorer" };

export default function DatasetPage() {
  const funnel = [
    { l: "Raw CSV rows", v: d.raw_total, n: "SMS Spam Collection file supplied to the group", tag: "Raw" },
    { l: "After exact duplicates", v: d.after_exact_dedup, n: `${d.exact_duplicates} identical (label, text) copies removed`, tag: "Cleaning" },
    { l: "Usable, uniquely worded", v: d.clean_total, n: `${d.after_exact_dedup - d.clean_total} more removed: empty, conflicting or repeated after normalisation`, tag: "Cleaned" },
  ];
  return (
    <>
      <PageHero
        eyebrow="Dataset explorer · SMS Spam Collection"
        title={<>5,572 messages.<br /><span className="text-fg-2">One in seven is spam.</span></>}
        lede="An existing labelled corpus assembled from several sources, including legitimate messages from the NUS SMS Corpus and spam reported to the UK Grumbletext forum. The raw label is v1 (ham or spam); the text is v2."
      />

      <Container className="pt-16 md:pt-24">
        {/* Raw vs cleaned stats */}
        <div className="grid gap-4 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <div className="card h-full p-6 md:p-8">
              <DistributionPanel />
            </div>
          </Reveal>
          <Reveal delay={0.08} className="md:col-span-7">
            <div className="card h-full p-6 md:p-8">
              <div className="eyebrow mb-8">From raw rows to modelling data</div>
              <ol className="space-y-5">
                {funnel.map((f, i) => (
                  <li key={f.l}>
                    <div className="mb-2 flex items-baseline justify-between gap-4">
                      <span className="flex items-center gap-3 text-[14px]">
                        <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-3">{f.tag}</span>
                        {f.l}
                      </span>
                      <span className="font-mono text-[20px]"><Counter value={f.v} /></span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
                      <div className={`h-full rounded-full ${i === 2 ? "bg-ham" : "bg-fg/40"}`} style={{ width: `${(f.v / d.raw_total) * 100}%` }} />
                    </div>
                    <p className="mt-1.5 text-[12.5px] text-fg-3">{f.n}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-8 grid grid-cols-2 gap-3 border-t border-line pt-6">
                {[
                  { l: "Training (80%)", v: d.train_total, s: `${d.train_ham.toLocaleString()} ham · ${d.train_spam} spam` },
                  { l: "Test (20%)", v: d.test_total, s: `${d.test_ham} ham · ${d.test_spam} spam` },
                ].map((x) => (
                  <div key={x.l} className="rounded-xl border border-line bg-bg-2 p-4">
                    <div className="text-[12.5px] text-fg-2">{x.l}</div>
                    <div className="mt-2 font-mono text-[26px] leading-none"><Counter value={x.v} /></div>
                    <div className="mt-2 font-mono text-[11px] text-fg-3">{x.s}</div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[12.5px] leading-relaxed text-fg-3">
                Stratified split, random_state = 42. Zero identical cleaned messages are shared between training and test.
              </p>
            </div>
          </Reveal>
        </div>

        {/* Length comparison */}
        <section className="mt-28 md:mt-36" aria-labelledby="len-title">
          <SectionHead
            index="A"
            eyebrow="Ham vs spam · message length"
            id="len-title"
            title={<>Spam talks<br /><span className="text-fg-2">for longer.</span></>}
            lede={`The median spam SMS is ${d.length.spam.median_chars} characters, compared with ${d.length.ham.median_chars} for ham. Length is a useful description, but a long message alone is not evidence of spam, and the models do not use it.`}
          />
          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12 [&>*]:min-w-0">
            <Reveal className="lg:col-span-8">
              <div className="card h-full p-6 md:p-8">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="eyebrow">Length distribution (share of each class, raw CSV)</span>
                  <span className="flex gap-4 text-[12px] text-fg-2">
                    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-ham" />Ham</span>
                    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-spam" />Spam</span>
                  </span>
                </div>
                <LengthHistogram />
              </div>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-4">
              <div className="card h-full p-6 md:p-8">
                <div className="eyebrow mb-6">Raw statistics</div>
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
                      <th scope="col" className="pb-3 text-left font-normal">Measure</th>
                      <th scope="col" className="pb-3 text-right font-normal text-ham">Ham</th>
                      <th scope="col" className="pb-3 text-right font-normal text-spam">Spam</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {[
                      ["Messages", d.raw_ham.toLocaleString(), d.raw_spam.toLocaleString()],
                      ["Share", `${d.raw_ham_pct}%`, `${d.raw_spam_pct}%`],
                      ["Median chars", d.length.ham.median_chars, d.length.spam.median_chars],
                      ["Middle 50%", `${d.length.ham.q1_chars}–${d.length.ham.q3_chars}`, `${d.length.spam.q1_chars}–${d.length.spam.q3_chars}`],
                      ["Median words", d.length.ham.median_words, d.length.spam.median_words],
                      ["Mean chars", d.length.ham.mean_chars, d.length.spam.mean_chars],
                    ].map(([k, a, b]) => (
                      <tr key={String(k)} className="border-t border-line">
                        <th scope="row" className="py-3 text-left font-sans font-normal text-fg-2">{k}</th>
                        <td className="py-3 text-right">{a}</td>
                        <td className="py-3 text-right">{b}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-5 text-[12px] text-fg-3">Exact duplicates in raw CSV: {d.exact_duplicates}.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Vocabulary & samples */}
        <section className="mt-28 md:mt-36" aria-labelledby="voc-title">
          <SectionHead
            index="B"
            eyebrow="Inside the vocabulary"
            id="voc-title"
            title={<>Words that tip<br /><span className="text-fg-2">the balance.</span></>}
            lede="Terms with the largest gap between the fitted Naive Bayes model's spam and ham likelihoods (log-likelihood ratio). These are associations in this historical corpus; no single word determines a label."
          />
          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12 [&>*]:min-w-0">
            <Reveal className="lg:col-span-6">
              <div className="card h-full p-6 md:p-8"><TopTerms /></div>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-6">
              <div className="card h-full p-6 md:p-8"><SampleExplorer /></div>
            </Reveal>
          </div>
        </section>
      </Container>
    </>
  );
}
