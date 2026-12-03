import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHero, Reveal, SectionHead } from "@/components/ui";
import { baseline, dataset as d, lr, nb } from "@/lib/experiment";

export const metadata: Metadata = { title: "About the Project" };

const OBJECTIVES = [
  { t: "Prepare a dataset of uniquely worded, labelled messages.", m: `Rows and classes counted before and after cleaning (${d.raw_total.toLocaleString()} → ${d.clean_total.toLocaleString()}); zero identical cleaned messages across the split.` },
  { t: "Select a classifier using only training data.", m: "Both models compared on mean spam F1 across the same five validation folds; winning settings reported." },
  { t: "Measure usefulness on unseen SMS.", m: "Test precision, recall, F1 and false alerts compared against an always-ham baseline; mistakes inspected." },
];

const METHOD = [
  ["Data", "SMS Spam Collection CSV. v1 = label (ham/spam), v2 = text. The three mostly empty unnamed columns are not used."],
  ["Cleaning", "Drop missing and exact duplicate rows → lowercase → replace punctuation & non-ASCII with spaces → keep ASCII letters and digits → collapse whitespace → drop empty and label-conflicting texts → keep one copy of each cleaned SMS."],
  ["Split", "80 / 20 stratified by label, random_state = 42: 4,100 training and 1,026 test messages."],
  ["Features", "TF-IDF, up to 3,000 terms chosen by training frequency, English stop words removed, smoothed IDF, L2 normalisation. Fitted inside each training fold only."],
  ["Models", "Logistic Regression (C ∈ {1, 3, 10}) and Multinomial Naive Bayes (α ∈ {0.1, 0.5, 1}) inside identical scikit-learn pipelines."],
  ["Selection", "GridSearchCV with five stratified folds, scoring = spam F1. Best: LR C = 10 (91.13%), NB α = 0.1 (92.02%). NB selected before the test set was used."],
];

const LIMITS = [
  ["Historical corpus", "The messages are from an older collection; today's spam campaigns use different wording, links and formats."],
  ["Single random split", "Test results come from one random 80/20 split of the same corpus. Similar campaign templates may still appear in both partitions."],
  ["Not validated on Malaysian SMS", "Malay and mixed Malay–English messages have not been independently evaluated. Results should not be assumed to transfer."],
  ["Words without order", "Word-level TF-IDF ignores word order and most context, so “free” as availability and “free” as a prize look alike."],
  ["Errors in both directions", `False positives (${nb.fp} legitimate messages flagged) and false negatives (${nb.fn} spam missed) both occurred on the test set.`],
  ["Lost characters", "Cleaning discards currency symbols, emoji and non-ASCII letters, and some source messages have fragments outside the v2 column."],
];

const FUTURE = [
  ["Character n-grams", "Recognise variants such as “fr33”, “FREEmsg” and spacing tricks that defeat whole-word features."],
  ["Word bigrams", "Capture short phrases (“call now”, “get free”) to recover some of the context single words lose."],
  ["Recent Malaysian SMS", "Freeze the pipeline and test it on a fresh, labelled collection; report recall and false alerts by language."],
  ["Multilingual classification", "Extend preprocessing and features to Malay, English and code-mixed messages."],
];

const TEAM = [
  ["Irfan Hakimi bin Ahmad Lutfi", "CS01085090"],
  ["Feng Yuxin", "CS01087232"],
  ["Yu Lu", "CS01087241"],
  ["Abdulla Umar Haziq bin Azis", "CS01085097"],
  ["Ahmad Danial bin Ezam", "CS01085153"],
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About the project · CSNB5213 Machine Learning and Data Analytics"
        title={<>Can the words alone<br /><span className="text-fg-2">give spam away?</span></>}
        lede="An SMS filter must catch spam without hiding legitimate messages. Because most messages are legitimate, a filter can look highly accurate while catching nothing. The project asks which of two text classifiers best balances catching spam and avoiding false alerts."
      />
      <Container className="pt-16 md:pt-24">
        {/* Problem */}
        <div className="grid gap-4 md:grid-cols-12">
          <Reveal className="md:col-span-7">
            <div className="card h-full p-6 md:p-10">
              <div className="eyebrow mb-5">Problem statement</div>
              <p className="text-[clamp(1.25rem,2.4vw,1.75rem)] leading-snug tracking-tight">
                This is <span className="text-ham">supervised binary classification</span>. During training, the algorithm sees
                SMS texts paired with known labels. When a new SMS arrives, it receives only the text and predicts one of two
                labels: <span className="font-mono text-ham">ham</span> or <span className="font-mono text-spam">spam</span>.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="md:col-span-5">
            <div className="card-quiet h-full p-6 md:p-10">
              <div className="eyebrow mb-5">Dataset</div>
              <p className="text-[14.5px] leading-relaxed text-fg-2">
                The SMS Spam Collection (Almeida &amp; Hidalgo, 2011, UCI Machine Learning Repository) combines legitimate messages
                from the NUS SMS Corpus with spam reported to the UK Grumbletext forum. The group used the supplied CSV of{" "}
                <span className="text-fg">{d.raw_total.toLocaleString()} rows</span> ({d.raw_spam_pct}% spam) rather than collecting
                or relabelling messages.
              </p>
              <Link href="/dataset" className="mt-6 inline-block text-[14px] text-ham hover:underline">Explore the dataset →</Link>
            </div>
          </Reveal>
        </div>

        {/* Objectives */}
        <section className="mt-28 md:mt-36" aria-labelledby="obj-title">
          <SectionHead index="01" eyebrow="Objectives" id="obj-title" title={<>Three objectives,<br /><span className="text-fg-2">each with evidence.</span></>} />
          <ol className="mt-12 border-t border-line">
            {OBJECTIVES.map((o, i) => (
              <Reveal key={o.t} delay={i * 0.05}>
                <li className="grid gap-4 border-b border-line py-8 md:grid-cols-12 md:gap-8">
                  <span className="font-mono text-[13px] text-ham md:col-span-1">0{i + 1}</span>
                  <h3 className="text-[clamp(1.25rem,2.4vw,1.75rem)] font-medium leading-snug tracking-tight md:col-span-6">{o.t}</h3>
                  <p className="text-[14px] leading-relaxed text-fg-2 md:col-span-5">{o.m}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Methodology */}
        <section className="mt-28 md:mt-36" aria-labelledby="method-title">
          <SectionHead index="02" eyebrow="Methodology" id="method-title" title={<>A fair contest,<br /><span className="text-fg-2">decided on training data.</span></>}
            lede="Both learners received exactly the same cleaned messages, folds and TF-IDF settings. The test set stayed sealed until the choice was made." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {METHOD.map(([t, b], i) => (
              <Reveal key={t} delay={i * 0.04}>
                <div className="card-quiet h-full p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-[16px] font-medium">{t}</span>
                    <span className="font-mono text-[11px] text-fg-3">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-fg-2">{b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Findings */}
        <section className="mt-28 md:mt-36" aria-labelledby="find-title">
          <SectionHead index="03" eyebrow="Model selection & findings" id="find-title" title={<>Naive Bayes,<br /><span className="text-fg-2">on the evidence.</span></>} />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { k: "Validation", v: "92.02% vs 91.13%", d: "Mean 5-fold spam F1, NB vs LR. NB chosen on this basis alone." },
              { k: "Test", v: `${nb.f1}% vs ${lr.f1}%`, d: `Spam F1 on 1,026 unseen messages: ${lr.fn - nb.fn} more spam caught, ${lr.fp - nb.fp} fewer false alerts.` },
              { k: "Baseline", v: `${baseline.accuracy}% accuracy`, d: "Always predicting ham. Catches 0 of 126 spam, showing why accuracy alone misleads." },
            ].map((c, i) => (
              <Reveal key={c.k} delay={i * 0.06}>
                <div className="card h-full p-6 md:p-8">
                  <div className="eyebrow mb-8">{c.k}</div>
                  <div className="font-mono text-[clamp(1.5rem,2.6vw,2rem)] leading-tight tracking-tight">{c.v}</div>
                  <p className="mt-4 text-[13.5px] leading-relaxed text-fg-2">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-4">
            <p className="card-quiet p-6 text-[15px] leading-relaxed text-fg-2 md:p-8">
              On the test set the selected classifier caught <span className="text-fg">{nb.tp} of {nb.tp + nb.fn}</span> spam messages
              with <span className="text-fg">{nb.fp}</span> false alerts. It outperformed both alternatives on spam F1, but the{" "}
              {nb.fn} missed messages show why a ham prediction cannot guarantee that a message is safe.
            </p>
          </Reveal>
        </section>

        {/* Limitations & future */}
        <section className="mt-28 md:mt-36" aria-labelledby="lim-title">
          <SectionHead index="04" eyebrow="Limitations" id="lim-title" title={<>Where these results<br /><span className="text-fg-2">do and don&apos;t apply.</span></>} />
          <div className="mt-12 grid gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {LIMITS.map(([t, b]) => (
              <div key={t} className="bg-bg p-6 md:p-8">
                <div className="mb-3 flex items-center gap-2.5 text-[15px] font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-spam" />
                  {t}
                </div>
                <p className="text-[13.5px] leading-relaxed text-fg-2">{b}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-28 md:mt-36" aria-labelledby="fut-title">
          <SectionHead index="05" eyebrow="Future improvements" id="fut-title" title={<>What we would<br /><span className="text-fg-2">test next.</span></>}
            lede="Each change would be compared against the current word features using the same training-fold protocol, with fresh data for the final assessment." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FUTURE.map(([t, b], i) => (
              <Reveal key={t} delay={i * 0.05}>
                <div className="card-quiet group h-full p-6 transition-colors hover:border-ham/40">
                  <div className="mb-10 font-mono text-[12px] text-fg-3 transition-colors group-hover:text-ham">→ 0{i + 1}</div>
                  <h3 className="text-[17px] font-medium">{t}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">{b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Team */}
        <section className="mt-28 md:mt-36" aria-labelledby="team-title">
          <SectionHead index="06" eyebrow="Group 1 · Section 02B" id="team-title" title={<>The team.</>} lede="CSNB5213 Machine Learning and Data Analytics, Semester 1 2026/2027. Presented 4 December 2026." />
          <ul className="mt-12 border-t border-line">
            {TEAM.map(([n, id]) => (
              <li key={id} className="flex items-center justify-between gap-4 border-b border-line py-5">
                <span className="text-[clamp(1.05rem,2vw,1.4rem)] tracking-tight">{n}</span>
                <span className="font-mono text-[12px] text-fg-3">{id}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-20" aria-label="References">
          <div className="eyebrow mb-4">References</div>
          <ol className="list-decimal space-y-2 pl-5 text-[12.5px] leading-relaxed text-fg-3">
            <li>Almeida, T., &amp; Hidalgo, J. (2011). <em>SMS Spam Collection</em> [Dataset]. UCI Machine Learning Repository. <a className="underline hover:text-fg" href="https://doi.org/10.24432/C5CC84">doi.org/10.24432/C5CC84</a></li>
            <li>Scikit-learn developers. <em>Text feature extraction and TF-IDF term weighting</em>. <a className="underline hover:text-fg" href="https://scikit-learn.org/stable/modules/feature_extraction.html#tfidf-term-weighting">scikit-learn.org</a></li>
            <li>Scikit-learn developers. <em>Multinomial Naive Bayes</em>. <a className="underline hover:text-fg" href="https://scikit-learn.org/stable/modules/naive_bayes.html#multinomial-naive-bayes">scikit-learn.org</a></li>
            <li>Scikit-learn developers. <em>Logistic regression</em>. <a className="underline hover:text-fg" href="https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression">scikit-learn.org</a></li>
            <li>Scikit-learn developers. <em>Tuning the hyper-parameters of an estimator</em>. <a className="underline hover:text-fg" href="https://scikit-learn.org/stable/modules/grid_search.html">scikit-learn.org</a></li>
          </ol>
        </section>
      </Container>
    </>
  );
}
