"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Item = { slug: string; company: string; section: string };

/** Product list for the KPI tree game: search, grouped by category, with ticks for trees already built. */
export default function KpiHub({ sections }: { sections: { section: string; items: Item[] }[] }) {
  const [q, setQ] = useState("");
  const [done, setDone] = useState<Record<string, { mistakes: number }>>({});
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem("prodscope.kpi.v1") || "{}"));
    } catch {}
  }, []);
  const needle = q.trim().toLowerCase();
  const count = Object.keys(done).length;
  return (
    <div className="kh">
      <div className="kh-bar">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 200 products, e.g. Zepto" aria-label="Search products" />
        <Link className="btn" href="/kpi/random">🎲 Random product</Link>
      </div>
      {count > 0 && <p className="kh-done">You have built {count} of 200 trees.</p>}
      {sections.map((s) => {
        const items = s.items.filter((t) => !needle || t.company.toLowerCase().includes(needle));
        if (!items.length) return null;
        return (
          <section key={s.section} className="kh-sec">
            <h2>{s.section}</h2>
            <div className="kh-grid">
              {items.map((t) => (
                <Link key={t.slug} href={`/kpi/${t.slug}`} className={`kh-item ${done[t.slug] ? "done" : ""}`}>
                  <span>{t.company}</span>
                  {done[t.slug] && <small>✓ {done[t.slug].mistakes} wrong</small>}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
