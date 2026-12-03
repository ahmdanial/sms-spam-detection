"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HEX, baseline, lr, nb, tuning, type ResultRow } from "@/lib/experiment";

const axis = { stroke: HEX.fg2, fontSize: 11, fontFamily: "var(--font-geist-mono)" };

function TooltipBox({ title, rows }: { title: string; rows: [string, string, string?][] }) {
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

/* ---------------- Confusion matrix ---------------- */
export function ConfusionMatrix() {
  const [which, setWhich] = useState<"nb" | "lr">("nb");
  const r: ResultRow = which === "nb" ? nb : lr;
  const [hover, setHover] = useState<string | null>(null);
  const cells = [
    { k: "tn", v: r.tn, row: "Actual ham", col: "Predicted ham", ok: true, rowTotal: r.tn + r.fp, desc: "Legitimate messages correctly delivered." },
    { k: "fp", v: r.fp, row: "Actual ham", col: "Predicted spam", ok: false, rowTotal: r.tn + r.fp, desc: "False alerts: legitimate messages the filter would hide." },
    { k: "fn", v: r.fn, row: "Actual spam", col: "Predicted ham", ok: false, rowTotal: r.fn + r.tp, desc: "Missed spam: unwanted messages allowed through." },
    { k: "tp", v: r.tp, row: "Actual spam", col: "Predicted spam", ok: true, rowTotal: r.fn + r.tp, desc: "Spam correctly caught." },
  ];
  const active = cells.find((c) => c.k === hover);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-line p-1" role="tablist" aria-label="Model">
          {(["nb", "lr"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={which === m}
              onClick={() => setWhich(m)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors ${which === m ? "bg-fg text-bg" : "text-fg-2 hover:text-fg"}`}
            >
              {m === "nb" ? "Multinomial NB" : "Logistic Regression"}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-fg-3">n = {r.tn + r.fp + r.fn + r.tp} test SMS</span>
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-2">
        <span />
        <span className="pb-1 text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">Predicted ham</span>
        <span className="pb-1 text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">Predicted spam</span>
        {[0, 1].map((ri) => (
          <div key={ri} className="contents">
            <span className="flex items-center pr-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3 [writing-mode:vertical-rl] rotate-180 sm:rotate-0 sm:[writing-mode:horizontal-tb]">
              {ri === 0 ? "Actual ham" : "Actual spam"}
            </span>
            {cells.slice(ri * 2, ri * 2 + 2).map((c) => {
              const share = c.v / c.rowTotal;
              const base = c.ok ? "166,243,106" : "240,120,100";
              const alpha = 0.08 + share * 0.55;
              return (
                <motion.button
                  key={`${which}-${c.k}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  onMouseEnter={() => setHover(c.k)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(c.k)}
                  onBlur={() => setHover(null)}
                  aria-label={`${c.row}, ${c.col}: ${c.v} messages (${(share * 100).toFixed(1)}% of the row). ${c.desc}`}
                  className="relative flex aspect-[4/3] min-w-0 flex-col justify-between rounded-2xl border p-3 text-left transition-transform hover:scale-[1.015] sm:p-5"
                  style={{ background: `rgba(${base},${alpha})`, borderColor: `rgba(${base},${0.2 + share * 0.4})` }}
                >
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg/70">{c.k.toUpperCase()}</span>
                  <span>
                    <span className="block font-mono text-[clamp(1.8rem,5vw,3.25rem)] leading-none tracking-tight text-fg">{c.v}</span>
                    <span className="mt-1 block font-mono text-[11px] text-fg/70">{(share * 100).toFixed(1)}% of row</span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-5 min-h-[2.75rem] text-[13.5px] leading-relaxed text-fg-2" aria-live="polite">
        {active ? (
          <>
            <span className="text-fg">{active.row} → {active.col}.</span> {active.desc}
          </>
        ) : (
          "Hover or focus a cell. Rows are true labels; columns are predictions. Colour intensity is the share of the row."
        )}
      </p>
    </div>
  );
}

/* ---------------- Precision vs recall ---------------- */
function isoF1(f: number) {
  const pts = [];
  for (let r = 70; r <= 100; r += 0.5) {
    const p = (f * r) / (2 * r - f);
    if (p >= 70 && p <= 100) pts.push({ recall: r, [`iso${f}`]: +p.toFixed(2) });
  }
  return pts;
}

export function PrecisionRecall() {
  const pts = [
    { model: "Multinomial Naive Bayes", recall: nb.recall, precision: nb.precision, f1: nb.f1, color: HEX.ham },
    { model: "Logistic Regression", recall: lr.recall, precision: lr.precision, f1: lr.f1, color: HEX.lr },
  ];
  const isoLines = [80, 85, 90, 95];
  const lineData = isoLines.flatMap(isoF1);

  return (
    <div className="h-[340px] w-full">
      <ResponsiveContainer>
        <ComposedChart margin={{ top: 10, right: 16, bottom: 24, left: 0 }}>
          <CartesianGrid stroke={HEX.line} />
          <XAxis type="number" dataKey="recall" domain={[70, 100]} ticks={[70, 75, 80, 85, 90, 95, 100]} unit="%" {...axis} tickLine={false} label={{ value: "Spam recall →", position: "insideBottom", offset: -14, fill: HEX.fg2, fontSize: 11 }} />
          <YAxis type="number" dataKey="precision" domain={[70, 100]} ticks={[70, 80, 90, 100]} unit="%" {...axis} tickLine={false} width={48} />
          {isoLines.map((f) => (
            <Line key={f} data={lineData.filter((d) => `iso${f}` in d)} dataKey={`iso${f}`} dot={false} stroke="rgba(255,255,255,.16)" strokeDasharray="3 4" isAnimationActive={false} activeDot={false} legendType="none">
              <LabelList dataKey={`iso${f}`} content={(props) => {
                const { x, y, index } = props as { x: number; y: number; index: number };
                return index === 0 ? <text x={x + 4} y={y - 4} fill={HEX.fg2} fontSize={10} fontFamily="var(--font-geist-mono)">F1 {f}</text> : null;
              }} />
            </Line>
          ))}
          <Scatter
            data={pts}
            dataKey="precision"
            shape={(props: unknown) => {
              const { cx, cy, payload } = props as { cx: number; cy: number; payload: (typeof pts)[0] };
              const sel = payload.model.startsWith("Multinomial");
              return (
                <g>
                  {sel && <circle cx={cx} cy={cy} r={16} fill="none" stroke={payload.color} strokeOpacity={0.4} />}
                  <circle cx={cx} cy={cy} r={8} fill={payload.color} />
                  <text x={cx + (sel ? 22 : 14)} y={cy + 4} fill={HEX.fg} fontSize={12}>{sel ? "Naive Bayes (selected)" : "Logistic Regression"}</text>
                </g>
              );
            }}
          />
          <Tooltip
            cursor={{ stroke: HEX.line }}
            content={({ active, payload }) => {
              const p = payload?.find((x) => (x.payload as { model?: string }).model)?.payload as (typeof pts)[0] | undefined;
              if (!active || !p) return null;
              return <TooltipBox title={p.model} rows={[["Precision", `${p.precision}%`], ["Recall", `${p.recall}%`], ["F1", `${p.f1}%`]]} />;
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- Model comparison ---------------- */
export function ModelComparison() {
  const [showBase, setShowBase] = useState(true);
  const metrics = [
    { k: "accuracy", l: "Accuracy" },
    { k: "precision", l: "Precision" },
    { k: "recall", l: "Recall" },
    { k: "f1", l: "F1-score" },
  ] as const;
  const data = metrics.map((m) => ({ metric: m.l, nb: nb[m.k], lr: lr[m.k], base: baseline[m.k] }));
  const series = [
    { key: "nb", name: "Multinomial NB", color: HEX.ham },
    { key: "lr", name: "Logistic Regression", color: HEX.lr },
    ...(showBase ? [{ key: "base", name: "Always ham", color: HEX.base }] : []),
  ];
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-4 text-[12.5px] text-fg-2">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.name}</li>
          ))}
        </ul>
        <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-fg-2">
          <input type="checkbox" checked={showBase} onChange={(e) => setShowBase(e.target.checked)} className="peer sr-only" />
          <span className="relative h-5 w-9 rounded-full border border-line-2 bg-bg-2 transition-colors peer-checked:bg-ham/30 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ham">
            <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-fg transition-all ${showBase ? "left-[18px]" : "left-0.5"}`} />
          </span>
          Show always-ham baseline
        </label>
      </div>
      <div className="h-[320px] w-full">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }} barGap={4} barCategoryGap="22%">
            <CartesianGrid stroke={HEX.line} vertical={false} />
            <XAxis dataKey="metric" {...axis} tickLine={false} axisLine={{ stroke: HEX.line }} />
            <YAxis domain={[0, 100]} unit="%" {...axis} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,.04)" }}
              content={({ active, payload, label }) =>
                active && payload ? (
                  <TooltipBox title={String(label)} rows={payload.map((p) => [String(p.name), `${(p.value as number).toFixed(2)}%`, p.color as string])} />
                ) : null
              }
            />
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[6, 6, 0, 0]} maxBarSize={38}>
                {s.key === "nb" && <LabelList dataKey="nb" position="top" fill={HEX.fg} fontSize={10.5} fontFamily="var(--font-geist-mono)" formatter={(v) => `${Number(v).toFixed(1)}`} />}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ---------------- Errors (counts) ---------------- */
export function ErrorCounts() {
  const rows = [
    { name: "Multinomial NB", fp: nb.fp, fn: nb.fn, sel: true },
    { name: "Logistic Regression", fp: lr.fp, fn: lr.fn, sel: false },
    { name: "Always ham", fp: baseline.fp, fn: baseline.fn, sel: false },
  ];
  const max = 126;
  return (
    <div className="space-y-6">
      {rows.map((r, i) => (
        <div key={r.name}>
          <div className="mb-2 flex items-baseline justify-between text-[13px]">
            <span className={r.sel ? "text-fg" : "text-fg-2"}>{r.name}</span>
            <span className="font-mono text-[11.5px] text-fg-2">
              <span className="text-[#f2b04a]">{r.fp}</span> false alerts · <span className="text-spam">{r.fn}</span> missed
            </span>
          </div>
          <div className="flex h-3 gap-1">
            <motion.div initial={{ width: 0 }} whileInView={{ width: `${(r.fp / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.1 }} className="rounded-full bg-[#f2b04a]" style={{ minWidth: r.fp ? 4 : 0 }} />
            <motion.div initial={{ width: 0 }} whileInView={{ width: `${(r.fn / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.1 + 0.1 }} className="rounded-full bg-spam" />
          </div>
        </div>
      ))}
      <p className="text-[12px] leading-relaxed text-fg-3">Scale: 126 messages = all spam in the test set. Fewer is better for both.</p>
    </div>
  );
}

/* ---------------- CV tuning ---------------- */
export function TuningChart() {
  const data = tuning.map((t) => ({
    label: `${t.model.startsWith("Logistic") ? "LR" : "NB"} · ${t.param === "alpha" ? "α" : "C"}=${t.value}`,
    f1: t.mean_f1,
    best: t.best,
    nbModel: t.model.startsWith("Multinomial"),
  }));
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 8 }}>
          <CartesianGrid stroke={HEX.line} horizontal={false} />
          <XAxis type="number" domain={[75, 95]} unit="%" {...axis} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="label" {...axis} tickLine={false} axisLine={false} width={86} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,.04)" }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof data)[0] | undefined;
              return active && p ? <TooltipBox title={p.label} rows={[["Mean CV spam F1", `${p.f1}%`], ["Best in family", p.best ? "yes" : "no"]]} /> : null;
            }}
          />
          <Bar
            dataKey="f1"
            radius={[0, 6, 6, 0]}
            maxBarSize={22}
            shape={(props: unknown) => {
              const { x, y, width, height, payload } = props as { x: number; y: number; width: number; height: number; payload: (typeof data)[0] };
              const c = payload.nbModel ? HEX.ham : HEX.lr;
              return <rect x={x} y={y} width={width} height={height} rx={5} fill={c} fillOpacity={payload.best ? 1 : 0.28} />;
            }}
          >
            <LabelList dataKey="f1" position="right" fill={HEX.fg} fontSize={11} fontFamily="var(--font-geist-mono)" formatter={(v) => `${v}%`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
