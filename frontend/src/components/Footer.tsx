import Link from "next/link";
import { Logo } from "./Nav";

export function Footer() {
  return (
    <footer className="mt-32 border-t border-line">
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo />
            <p className="display mt-8 text-[clamp(2rem,4vw,3rem)]">
              Spam off. <span className="text-ham">Ham on.</span>
            </p>
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-fg-2">
              SMS Spam Detection: an intelligent message classification system. Built for CSNB5213 Machine
              Learning and Data Analytics, Group 1 · Section 02B, Semester 1 2026/2027.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 md:col-span-7 md:grid-cols-3">
            <div>
              <div className="eyebrow mb-4">Product</div>
              <ul className="space-y-2.5 text-[14px] text-fg-2">
                <li><Link className="hover:text-fg" href="/#studio">Detection studio</Link></li>
                <li><Link className="hover:text-fg" href="/how-it-works">How it works</Link></li>
              </ul>
            </div>
            <div>
              <div className="eyebrow mb-4">Evidence</div>
              <ul className="space-y-2.5 text-[14px] text-fg-2">
                <li><Link className="hover:text-fg" href="/performance">Model performance</Link></li>
                <li><Link className="hover:text-fg" href="/dataset">Dataset explorer</Link></li>
                <li><Link className="hover:text-fg" href="/about">Methodology</Link></li>
              </ul>
            </div>
            <div className="col-span-2 md:col-span-1">
              <div className="eyebrow mb-4">Stack</div>
              <p className="font-mono text-[12px] leading-6 text-fg-2">
                scikit-learn 1.8 · FastAPI
                <br />
                Next.js · Recharts
              </p>
            </div>
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t border-line pt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-3 sm:flex-row sm:justify-between">
          <span>Dataset: SMS Spam Collection, Almeida &amp; Hidalgo (2011), UCI</span>
          <span>Predictions are not guarantees</span>
        </div>
      </div>
    </footer>
  );
}
