"use client";

import { useEffect, useRef } from "react";

/**
 * Abstract message-flow field: message "packets" travel left → right, cross a
 * scanning gate and split into a ham stream (up, green) and a spam stream
 * (down, coral). Purely decorative; ~13% of packets are spam, echoing the corpus.
 */
type Packet = { x: number; y: number; v: number; w: number; spam: boolean; lane: number; a: number };

export function FlowCanvas({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, running = true;
    let packets: Packet[] = [];

    const gateX = () => w * 0.58;
    const spawn = (initial = false): Packet => ({
      x: initial ? Math.random() * w : -40 - Math.random() * 200,
      y: h * (0.28 + Math.random() * 0.44),
      v: 0.5 + Math.random() * 1.1,
      w: 10 + Math.random() * 26,
      spam: Math.random() < 0.134,
      lane: Math.random(),
      a: 0.25 + Math.random() * 0.55,
    });

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(110, w / 11));
      packets = Array.from({ length: n }, () => spawn(true));
    };

    const targetY = (p: Packet) => (p.spam ? h * (0.78 + p.lane * 0.14) : h * (0.1 + p.lane * 0.3));

    let t = 0;
    const draw = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      const gx = gateX();

      // gate
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(166,243,106,0)");
      grad.addColorStop(0.5, "rgba(166,243,106,0.55)");
      grad.addColorStop(1, "rgba(166,243,106,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(gx, h * 0.12, 1, h * 0.76);
      // scanning tick on gate
      const sy = h * 0.2 + ((t * 1.4) % (h * 0.6));
      ctx.fillStyle = "rgba(166,243,106,0.9)";
      ctx.fillRect(gx - 6, sy, 13, 1);

      for (const p of packets) {
        if (!reduce) {
          p.x += p.v;
          if (p.x > gx) {
            const ty = targetY(p);
            p.y += (ty - p.y) * 0.018 * p.v;
          }
          if (p.x > w + 60) Object.assign(p, spawn());
        } else if (p.x > gx) {
          p.y = p.y + (targetY(p) - p.y) * Math.min(1, (p.x - gx) / (w - gx));
        }
        const past = p.x > gx;
        const col = past ? (p.spam ? "240,120,100" : "166,243,106") : "244,244,241";
        const alpha = past ? Math.min(0.95, p.a + 0.25) : p.a * 0.6;
        ctx.fillStyle = `rgba(${col},${alpha})`;
        const ph = 3;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, ph, 2);
        ctx.fill();
        // trailing tail
        ctx.fillStyle = `rgba(${col},${alpha * 0.18})`;
        ctx.fillRect(p.x - p.w * 1.6, p.y + 1, p.w * 1.6, 1);
      }
      if (!reduce && running) raf = requestAnimationFrame(draw);
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => { resize(); if (reduce) draw(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      const vis = e.isIntersecting;
      if (vis && !running && !reduce) { running = true; raf = requestAnimationFrame(draw); }
      if (!vis) { running = false; cancelAnimationFrame(raf); }
    });
    io.observe(canvas);
    return () => { running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
