"use client";

const COLORS = ["#6366f1", "#a855f7", "#ec4899", "#f59e0b", "#16a34a", "#2dd4bf"];

/** A light burst of confetti from a point (or the top centre). No library, removed after it falls. */
export function celebrate(opts: { x?: number; y?: number; count?: number; emoji?: string } = {}) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  const x = opts.x ?? window.innerWidth / 2;
  const y = opts.y ?? window.innerHeight * 0.35;
  const n = opts.count ?? 36;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 160;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist - 80}px`);
    p.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    p.style.animationDelay = `${Math.random() * 0.08}s`;
    if (opts.emoji && i % 6 === 0) {
      p.textContent = opts.emoji;
      p.className = "emo";
    } else {
      p.style.background = COLORS[i % COLORS.length];
      if (i % 3 === 0) p.style.borderRadius = "50%";
    }
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1700);
}

/** Confetti from the centre of an element. */
export function celebrateAt(el: Element | null, emoji?: string, count?: number) {
  if (!el) return celebrate({ emoji, count });
  const r = el.getBoundingClientRect();
  celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2, emoji, count });
}
