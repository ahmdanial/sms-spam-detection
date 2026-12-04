"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { FlowCanvas } from "./FlowCanvas";
import { dataset, nb } from "@/lib/experiment";

const EASE = [0.22, 1, 0.36, 1] as const;
const LINES = ["Not Every", "Message Deserves", "Your Attention."];

// Real, labelled messages from the corpus (shown with their dataset labels).
const CARDS = [
  { label: "ham", text: "Ok lar... Joking wif u oni...", off: "mt-10", d: 0.9 },
  { label: "spam", text: "Free entry in 2 a wkly comp to win FA Cup final tkts…", off: "mt-0", d: 1.1 },
  { label: "ham", text: "Nah I don't think he goes to usf, he lives around here though", off: "mt-16", d: 1.3 },
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} className="relative min-h-[100svh] overflow-hidden border-b border-line">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <FlowCanvas className="absolute inset-0 h-full w-full opacity-50 md:opacity-90" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_60%,rgba(16,19,24,.95)_10%,transparent_60%)]" />

      <motion.div style={{ y, opacity: fade }} className="relative mx-auto flex min-h-[100svh] max-w-[1360px] flex-col justify-end px-4 pb-14 pt-32 sm:px-8 md:pb-20">
        {/* Floating corpus cards + detection indicator (in flow, so they never cover the headline) */}
        <div className="pointer-events-none mb-12 hidden items-start justify-end gap-5 xl:flex" aria-hidden>
          {CARDS.map((c, i) => (
            <motion.div
              key={i}
              className={`${c.off} w-[250px]`}
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1, ease: EASE, delay: c.d }}
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut" }}
                className="rounded-2xl border border-line bg-card/80 p-4 backdrop-blur-md"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">Corpus · labelled</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                      c.label === "spam" ? "bg-spam/15 text-spam" : "bg-ham/15 text-ham"
                    }`}
                  >
                    {c.label}
                  </span>
                </div>
                <p className="text-[13px] leading-snug text-fg/90">{c.text}</p>
              </motion.div>
            </motion.div>
          ))}
          <motion.div
            className="ml-4 mt-6 flex flex-col items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4, duration: 1 }}
          >
            <div className="relative flex h-16 w-16 items-center justify-center">
              <span className="pulse-ring absolute inset-0 rounded-full border border-ham/50" />
              <svg className="absolute inset-0 animate-[spin_3.5s_linear_infinite]" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,.12)" />
                <path d="M32 2 A30 30 0 0 1 62 32" fill="none" stroke="#a6f36a" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className="h-2 w-2 rounded-full bg-ham" />
            </div>
            <div className="mt-3 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.16em] text-ham">Scanning</div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="eyebrow mb-8 flex flex-wrap items-center gap-3"
        >
          <span className="rounded-full border border-line-2 px-2.5 py-1 text-fg">SMS Spam Detection</span>
          <span>Spam off. <span className="text-ham">Ham on.</span></span>
        </motion.div>

        <h1 className="display text-[clamp(3rem,9vw,9rem)]">
          {LINES.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.06em]">
              <motion.span
                className={`block ${i === 2 ? "text-fg-2" : ""}`}
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 1.1, ease: EASE, delay: 0.15 + i * 0.12 }}
              >
                {i === 2 ? (
                  <>
                    Your <span className="text-fg">Attention</span>
                    <span className="text-ham">.</span>
                  </>
                ) : (
                  line
                )}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.7 }}
          className="mt-10 grid gap-10 md:grid-cols-12 md:items-end"
        >
          <p className="max-w-lg text-[17px] leading-relaxed text-fg-2 md:col-span-5">
            An intelligent SMS classification system powered by machine learning. Detect unwanted messages,
            identify suspicious patterns and understand how text-based classification works.
          </p>
          <div className="flex flex-wrap gap-3 md:col-span-4">
            <Link
              href="#studio"
              className="group inline-flex items-center gap-3 rounded-full bg-ham px-6 py-3.5 text-[15px] font-medium text-bg transition-transform hover:scale-[1.03]"
            >
              Try Detection
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex items-center rounded-full border border-line-2 px-6 py-3.5 text-[15px] transition-colors hover:bg-white/5"
            >
              Explore the Technology
            </Link>
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-line pt-5 md:col-span-3 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            {[
              [dataset.clean_total.toLocaleString(), "messages"],
              ["3,000", "features"],
              [`${nb.f1}%`, "spam F1"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-mono text-[15px] text-fg">{v}</dd>
                <dd aria-hidden className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">{l}</dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </motion.div>
    </section>
  );
}
