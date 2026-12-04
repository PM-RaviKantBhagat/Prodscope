"use client";

import Link from "next/link";
import { useState } from "react";

type Item = { slug: string; company: string; section: string };

/** Searchable list of the 200 products, grouped by category, linking to `${base}/${slug}`. */
export default function ProductList({ sections, base, doneKeys = [], random = true }: { sections: { section: string; items: Item[] }[]; base: string; doneKeys?: string[]; random?: boolean }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  return (
    <div className="kh">
      <div className="kh-bar">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 200 products, e.g. Swiggy" aria-label="Search products" />
        {random && <Link className="btn" href={`${base}/random`}>🎲 Random</Link>}
      </div>
      {sections.map((s) => {
        const items = s.items.filter((t) => !needle || t.company.toLowerCase().includes(needle));
        if (!items.length) return null;
        return (
          <section key={s.section} className="kh-sec">
            <h2>{s.section}</h2>
            <div className="kh-grid">
              {items.map((t) => (
                <Link key={t.slug} href={`${base}/${t.slug}`} className="kh-item">
                  <span>{t.company}</span>
                  {doneKeys.includes(t.slug) && <small>✓ solved</small>}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
