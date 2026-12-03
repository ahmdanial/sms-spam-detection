import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Studio } from "@/components/Studio";
import { Container, Counter, Reveal, SectionHead } from "@/components/ui";
import { baseline, dataset, lr, nb } from "@/lib/experiment";

const TICKER = [
  "Supervised binary classification",
  "TF-IDF · 3,000 terms",
  "Multinomial Naive Bayes · α = 0.1",
  "5-fold stratified CV",
  "Held-out test · 1,026 SMS",
  "Zero cleaned-text overlap between train and test",
];

export default function Home() {
  return (
    <>
      <Hero />

      {/* ticker */}
      <div className="overflow-hidden border-b border-line py-4" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-mono text-[12px] uppercase tracking-[0.14em] text-fg-3">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-10">
              {t}
              <span className="h-1 w-1 rounded-full bg-ham" />
            </span>
          ))}
        </div>
      </div>

      <section id="studio" className="pt-24 md:pt-36" aria-labelledby="studio-title">
        <Container>
          <SectionHead
            index="01"
            eyebrow="Detection Studio"
            id="studio-title"
            title={
              <>
                Paste a message.
                <br />
                <span className="text-fg-2">Read the verdict.</span>
              </>
            }
            lede="Every result below is computed live by the persisted scikit-learn pipeline on the Python API: the same cleaning, vocabulary and fitted Naive Bayes weights as the experiment. Nothing is decided by keyword rules in the browser."
          />
          <Reveal className="mt-12 md:mt-16">
            <Studio />
          </Reveal>
        </Container>
      </section>

      {/* Bento overview */}
      <section className="pt-28 md:pt-40" aria-labelledby="overview-title">
        <Container>
          <SectionHead
            index="02"
            eyebrow="At a glance"
            id="overview-title"
            title={
              <>
                Accuracy is easy.
                <br />
                <span className="text-fg-2">Catching spam isn&apos;t.</span>
              </>
            }
            lede={`A filter that never flags anything is already ${baseline.accuracy}% accurate on this test set, because most SMS are legitimate. That is why the project chose models on spam F1, not accuracy.`}
          />

          <div className="mt-14 grid gap-4 md:grid-cols-12">
            <Reveal className="md:col-span-6 md:row-span-2">
              <Link href="/performance" className="card group flex h-full flex-col justify-between p-7 transition-colors hover:border-line-2 md:p-9">
                <div className="flex items-center justify-between">
                  <span className="eyebrow">Selected model · held-out test</span>
                  <span className="text-fg-3 transition-transform group-hover:translate-x-1">→</span>
                </div>
                <div className="mt-14">
                  <div className="display text-[clamp(4rem,11vw,9rem)] text-ham">
                    <Counter value={nb.tp} />
                    <span className="text-fg-3">/{nb.tp + nb.fn}</span>
                  </div>
                  <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-fg-2">
                    spam messages caught by Multinomial Naive Bayes, while wrongly flagging only{" "}
                    <span className="text-fg">{nb.fp} of {nb.tn + nb.fp}</span> legitimate ones.
                  </p>
                </div>
              </Link>
            </Reveal>
            {[
              { v: nb.f1, s: "%", d: 2, l: "Spam F1", n: `vs ${lr.f1}% Logistic Regression`, href: "/performance" },
              { v: nb.precision, s: "%", d: 2, l: "Precision", n: "of spam flags were correct", href: "/performance" },
              { v: dataset.raw_total, s: "", d: 0, l: "Raw messages", n: `${dataset.clean_total.toLocaleString()} after cleaning`, href: "/dataset" },
              { v: dataset.raw_spam_pct, s: "%", d: 2, l: "Spam share", n: "class imbalance in the raw CSV", href: "/dataset" },
            ].map((c, i) => (
              <Reveal key={c.l} delay={0.05 * i} className="md:col-span-3">
                <Link href={c.href} className="card-quiet group flex h-full min-h-[190px] flex-col justify-between gap-6 p-6 transition-colors hover:border-line-2">
                  <div>
                    <div className="eyebrow mb-3">{c.l}</div>
                    <div className="font-mono text-[clamp(2rem,4vw,2.75rem)] leading-none tracking-tight">
                      <Counter value={c.v} decimals={c.d} suffix={c.s} />
                    </div>
                  </div>
                  <p className="text-[12.5px] leading-snug text-fg-2">{c.n}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Workflow teaser */}
      <section className="pt-28 md:pt-40">
        <Container>
          <Reveal>
            <Link href="/how-it-works" className="group relative block overflow-hidden rounded-[28px] border border-line bg-bg-2 p-8 md:p-14">
              <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
              <div className="relative grid gap-10 md:grid-cols-12 md:items-end">
                <div className="md:col-span-7">
                  <div className="eyebrow mb-5">03 · How it works</div>
                  <h2 className="display text-[clamp(2.2rem,5.5vw,4.5rem)]">
                    From words to a verdict in five steps.
                  </h2>
                </div>
                <div className="md:col-span-5">
                  <ol className="flex flex-wrap gap-2 font-mono text-[12px] text-fg-2">
                    {["SMS input", "Preprocessing", "TF-IDF", "Naive Bayes", "Prediction"].map((s, i) => (
                      <li key={s} className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5">
                        <span className="text-ham">0{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                  <span className="mt-8 inline-flex items-center gap-3 text-[15px]">
                    Explore the pipeline <span className="transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </div>
              </div>
            </Link>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
