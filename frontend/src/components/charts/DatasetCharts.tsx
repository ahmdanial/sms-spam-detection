"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { HEX, dataset, experiment } from "@/lib/experiment";

const axis = { stroke: HEX.fg2, fontSize: 11, fontFamily: "var(--font-geist-mono)" };

function Tip({ title, rows }: { title: string; rows: [string, string, string?][] }) {
  return (
    <div className="rounded-xl border border-line-2 bg-bg/95 px-3.5 py-3 shadow-2xl backdrop-blur">
      <div className="mb-1.5 text-[12px] font-medium text-fg">{title}</div>
      {rows.map(([k, v, c]) => (
        <div key={k} className="flex items-center justify-between gap-6 font-mono text-[11.5px]">
          <span className="flex items-center gap-1.5 text-fg-2">
            {c && <span className="h-2 w-2 rounded-full" style={{ background: c }} />}
            {k}
          </span>
          <span className="text-fg">{v}</span>
        </div>
      ))}
    </div>
  );
}

export function ClassDonut({ view }: { view: "raw" | "clean" }) {
  const d = dataset;
  const ham = view === "raw" ? d.raw_ham : d.clean_ham;
  const spam = view === "raw" ? d.raw_spam : d.clean_spam;
  const total = ham + spam;
  const data = [
    { name: "Ham", value: ham, color: HEX.ham },
    { name: "Spam", value: spam, color: HEX.spam },
  ];
  return (
    <div className="relative h-[240px] w-full">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius="68%" outerRadius="92%" paddingAngle={2} startAngle={90} endAngle={-270} stroke="none">
            {data.map((e) => <Cell key={e.name} fill={e.color} />)}
          </Pie>
          <Tooltip content={({ active, payload }) => {
            const p = payload?.[0];
            return active && p ? <Tip title={String(p.name)} rows={[["Messages", (p.value as number).toLocaleString()], ["Share", `${(((p.value as number) / total) * 100).toFixed(2)}%`]]} /> : null;
          }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[28px] leading-none tracking-tight">{total.toLocaleString()}</span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">{view} messages</span>
      </div>
    </div>
  );
}

export function DistributionPanel() {
  const [view, setView] = useState<"raw" | "clean">("raw");
  const d = dataset;
  const ham = view === "raw" ? d.raw_ham : d.clean_ham;
  const spam = view === "raw" ? d.raw_spam : d.clean_spam;
  const total = ham + spam;
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <span className="eyebrow">Class distribution</span>
        <div className="inline-flex rounded-full border border-line p-1" role="tablist" aria-label="Dataset view">
          {(["raw", "clean"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`rounded-full px-3 py-1 text-[12px] transition-colors ${view === v ? "bg-fg text-bg" : "text-fg-2 hover:text-fg"}`}>
              {v === "raw" ? "Raw CSV" : "Cleaned"}
            </button>
          ))}
        </div>
      </div>
      <ClassDonut view={view} />
      <dl className="mt-6 grid grid-cols-2 gap-3">
        {[
          { l: "Ham", v: ham, c: "bg-ham" },
          { l: "Spam", v: spam, c: "bg-spam" },
        ].map((x) => (
          <div key={x.l} className="rounded-xl border border-line bg-bg-2 p-4">
            <dt className="flex items-center gap-2 text-[12.5px] text-fg-2"><span className={`h-2 w-2 rounded-full ${x.c}`} />{x.l}</dt>
            <dd className="mt-2 font-mono text-[22px] leading-none">{x.v.toLocaleString()}</dd>
            <dd className="mt-1.5 font-mono text-[11px] text-fg-3">{((x.v / total) * 100).toFixed(2)}%</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function LengthHistogram() {
  const data = dataset.length_histogram;
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 8, bottom: 20, left: 0 }} barGap={1} barCategoryGap="14%">
          <CartesianGrid stroke={HEX.line} vertical={false} />
          <XAxis dataKey="lo" {...axis} tickLine={false} axisLine={{ stroke: HEX.line }} tickFormatter={(v) => (v === 240 ? "240+" : String(v))} label={{ value: "Characters per SMS", position: "insideBottom", offset: -12, fill: HEX.fg2, fontSize: 11 }} />
          <YAxis unit="%" {...axis} tickLine={false} axisLine={false} width={40} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,.04)" }} content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[0] | undefined;
            return active && p ? <Tip title={`${p.bin} characters`} rows={[["Ham", `${p.ham}% of ham`, HEX.ham], ["Spam", `${p.spam}% of spam`, HEX.spam]]} /> : null;
          }} />
          <Bar dataKey="ham" fill={HEX.ham} radius={[4, 4, 0, 0]} />
          <Bar dataKey="spam" fill={HEX.spam} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SampleExplorer() {
  const [filter, setFilter] = useState<"all" | "ham" | "spam">("all");
  const items = experiment.samples.filter((s) => filter === "all" || s.label === filter);
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow">Sample messages from the corpus</span>
        <div className="inline-flex rounded-full border border-line p-1" role="tablist" aria-label="Filter samples">
          {(["all", "ham", "spam"] as const).map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-[12px] capitalize transition-colors ${filter === f ? "bg-fg text-bg" : "text-fg-2 hover:text-fg"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>
      <motion.ul layout className="grid gap-3 sm:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {items.map((s) => (
            <motion.li
              layout
              key={s.text}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl border border-line bg-bg-2 p-4"
            >
              <span className={`mb-2.5 inline-block rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${s.label === "spam" ? "bg-spam/15 text-spam" : "bg-ham/15 text-ham"}`}>
                {s.label}
              </span>
              <p className="text-[13.5px] leading-snug text-fg/90">{s.text}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <p className="mt-4 text-[12px] text-fg-3">Shown with their dataset labels. Long numbers are partially masked (••).</p>
    </div>
  );
}

export function TopTerms() {
  const t = experiment.top_terms;
  const max = Math.max(...t.spam.map((x) => Math.abs(x.llr)), ...t.ham.map((x) => Math.abs(x.llr)));
  return (
    <div className="grid gap-8 md:grid-cols-2">
      {(["ham", "spam"] as const).map((k) => (
        <div key={k}>
          <div className={`mb-4 font-mono text-[11px] uppercase tracking-[0.14em] ${k === "spam" ? "text-spam" : "text-ham"}`}>
            Strongest {k} evidence
          </div>
          <ul className="space-y-2">
            {t[k].slice(0, 10).map((x, i) => (
              <li key={x.term} className="grid grid-cols-[90px_1fr_52px] items-center gap-3">
                <span className="truncate font-mono text-[12.5px]">{x.term}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                  <motion.span
                    className={`block h-full rounded-full ${k === "spam" ? "bg-spam" : "bg-ham"}`}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(Math.abs(x.llr) / max) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: i * 0.04 }}
                  />
                </span>
                <span className="text-right font-mono text-[11px] text-fg-3">{x.llr > 0 ? "+" : ""}{x.llr.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
