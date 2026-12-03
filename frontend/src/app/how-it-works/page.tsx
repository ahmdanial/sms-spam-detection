import type { Metadata } from "next";
import { Workflow } from "@/components/Workflow";
import { Container, PageHero, Reveal, SectionHead } from "@/components/ui";

export const metadata: Metadata = { title: "How It Works" };

const CONCEPTS = [
  {
    t: "Supervised learning",
    d: "During training the algorithm saw 4,100 messages together with their correct labels. It learned which patterns of words go with each label. New messages arrive with text only.",
  },
  {
    t: "Why not keyword rules?",
    d: "A rule like “flag every message containing free” would hide “When you get free, call me”. A model weighs many words at once and learns the weights from data, though it can still make that mistake.",
  },
  {
    t: "Why TF-IDF?",
    d: "Counting words over-rewards common ones. TF-IDF boosts words that are distinctive for a message and shrinks words that appear everywhere. Values are normalised so long and short messages are comparable.",
  },
  {
    t: "Why Naive Bayes?",
    d: "It was compared fairly with Logistic Regression on the same folds and features. It scored higher mean spam F1 in validation (92.02% vs 91.13%) and then held up on unseen messages.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works · the ML workflow"
        title={<>From words<br /><span className="text-fg-2">to a verdict.</span></>}
        lede="Five stages turn a text message into a classification. Trace any message through them below; every value in the live trace is returned by the real model on the API."
      />
      <Container className="pt-16 md:pt-24">
        <Reveal>
          <Workflow />
        </Reveal>

        <section className="mt-28 md:mt-36" aria-labelledby="concepts-title">
          <SectionHead index="A" eyebrow="Plain-language notes" id="concepts-title" title={<>The ideas,<br /><span className="text-fg-2">without the jargon.</span></>} />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {CONCEPTS.map((c, i) => (
              <Reveal key={c.t} delay={i * 0.05}>
                <div className="card-quiet h-full p-6 transition-colors hover:border-line-2 md:p-8">
                  <div className="mb-6 font-mono text-[12px] text-ham">0{i + 1}</div>
                  <h3 className="text-[20px] font-semibold tracking-tight">{c.t}</h3>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-fg-2">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-28 md:mt-36" aria-labelledby="arch-title">
          <SectionHead index="B" eyebrow="System architecture" id="arch-title" title={<>Trained once.<br /><span className="text-fg-2">Served instantly.</span></>}
            lede="The pipeline is fitted offline by train.py, saved with joblib, and loaded once when the API starts. Each request reuses it without retraining." />
          <Reveal className="mt-12">
            <div className="card overflow-x-auto p-6 md:p-10">
              <ol className="flex min-w-[720px] items-stretch gap-3 font-mono text-[12px]">
                {[
                  ["spam.csv", "5,572 rows"],
                  ["train.py", "clean · split · 5-fold grid search"],
                  ["selected_pipeline.joblib", "TF-IDF + MultinomialNB(α=0.1)"],
                  ["FastAPI", "POST /api/predict"],
                  ["Next.js", "Detection Studio"],
                ].map(([a, b], i, arr) => (
                  <li key={a} className="flex flex-1 items-center gap-3">
                    <div className={`flex-1 rounded-xl border p-4 ${i === 2 ? "border-ham/40 bg-ham/[0.05]" : "border-line bg-bg-2"}`}>
                      <div className="text-fg">{a}</div>
                      <div className="mt-1.5 text-[11px] text-fg-3">{b}</div>
                    </div>
                    {i < arr.length - 1 && <span className="text-fg-3">→</span>}
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </section>
      </Container>
    </>
  );
}
