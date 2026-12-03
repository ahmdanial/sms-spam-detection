"use client";

import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Animated number that counts up once it scrolls into view. */
export function Counter({
  value,
  decimals = 0,
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);

  const shown = reduce && inView ? value : display;
  const text = shown.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return (
    <span ref={ref} className={className} aria-label={`${value.toFixed(decimals)}${suffix}`}>
      <span aria-hidden>
        {text}
        {suffix}
      </span>
    </span>
  );
}

export function SectionHead({
  index,
  eyebrow,
  title,
  lede,
  id,
}: {
  index: string;
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="grid gap-6 md:grid-cols-12 md:items-end">
      <Reveal className="md:col-span-7">
        <div className="eyebrow mb-5 flex items-center gap-3">
          <span className="text-ham">{index}</span>
          <span className="h-px w-8 bg-line-2" />
          {eyebrow}
        </div>
        <h2 id={id} className="display text-[clamp(2.4rem,6vw,5rem)]">
          {title}
        </h2>
      </Reveal>
      {lede && (
        <Reveal delay={0.1} className="md:col-span-5 md:pb-2">
          <p className="max-w-md text-[15px] leading-relaxed text-fg-2">{lede}</p>
        </Reveal>
      )}
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "ham" | "spam";
}) {
  const tones = {
    neutral: "border-line-2 text-fg-2",
    ham: "border-ham/40 text-ham bg-ham/[0.06]",
    spam: "border-spam/40 text-spam bg-spam/[0.06]",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function PageHero({
  eyebrow,
  title,
  lede,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative mx-auto max-w-[1360px] px-4 pb-16 pt-36 sm:px-8 md:pb-24 md:pt-44">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          <div className="eyebrow mb-6">{eyebrow}</div>
          <h1 className="display max-w-5xl text-[clamp(2.8rem,8.5vw,7.5rem)]">{title}</h1>
          <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-fg-2">{lede}</p>
        </motion.div>
      </div>
    </section>
  );
}

export const Container = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`mx-auto max-w-[1360px] px-4 sm:px-8 ${className}`}>{children}</div>
);
