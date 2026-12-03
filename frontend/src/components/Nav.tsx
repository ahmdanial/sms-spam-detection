"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useModelStatus } from "./Providers";

const LINKS = [
  { href: "/#studio", label: "Detect" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/performance", label: "Performance" },
  { href: "/dataset", label: "Dataset" },
  { href: "/about", label: "About" },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <rect x="0.5" y="0.5" width="25" height="25" rx="7" fill="none" stroke="rgba(255,255,255,.2)" />
        <path d="M6 9.5h9M6 13h14M6 16.5h6" stroke="#f4f4f1" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="19" cy="17" r="2.6" fill="#a6f36a" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">Signalcheck</span>
    </span>
  );
}

export function StatusDot() {
  const { status } = useModelStatus();
  const map = {
    checking: { c: "bg-fg-3", t: "Checking model" },
    online: { c: "bg-ham", t: "Model online" },
    offline: { c: "bg-spam", t: "Model offline" },
  } as const;
  const s = map[status];
  return (
    <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-2" role="status">
      <span className="relative flex h-2 w-2">
        {status === "online" && <span className={`pulse-ring absolute inset-0 rounded-full ${s.c}`} />}
        <span className={`relative h-2 w-2 rounded-full ${s.c}`} />
      </span>
      {s.t}
    </span>
  );
}

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <nav
        aria-label="Primary"
        className={`mx-auto flex max-w-[1360px] items-center justify-between rounded-2xl border px-4 py-3 transition-colors duration-500 sm:px-5 ${
          scrolled || open ? "border-line bg-bg/80 backdrop-blur-xl" : "border-transparent"
        }`}
      >
        <Link href="/" aria-label="Signalcheck home" className="rounded-md">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = l.href !== "/#studio" && pathname === l.href;
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-[13.5px] transition-colors ${
                    active ? "text-fg" : "text-fg-2 hover:text-fg"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-full bg-white/[0.07]"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="hidden items-center gap-5 whitespace-nowrap lg:flex">
          <StatusDot />
          <Link
            href="/#studio"
            className="rounded-full bg-fg px-4 py-2 text-[13px] font-medium text-bg transition-transform hover:scale-[1.03]"
          >
            Try Detection
          </Link>
        </div>
        <button
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="relative block h-3 w-4">
            <span className={`absolute left-0 h-px w-4 bg-fg transition-all ${open ? "top-1.5 rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 h-px w-4 bg-fg transition-all ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
          </span>
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-2 max-w-[1360px] rounded-2xl border border-line bg-bg/95 p-3 backdrop-blur-xl lg:hidden"
          >
            <ul>
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-3 text-[17px] hover:bg-white/5"
                  >
                    {l.label}
                    <span className="text-fg-3">→</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-3 pb-1 pt-3">
              <StatusDot />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
