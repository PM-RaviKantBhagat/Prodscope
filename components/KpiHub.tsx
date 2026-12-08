"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dailySlug, isHard, loadProgress, setHard, today, type GameId, type KpiProgress } from "@/lib/kpi/progress";

type Item = { slug: string; company: string; section: string };

const LABELS: Record<GameId, { unit: string; today: string; done: string; base: string }> = {
  kpi: { unit: "trees built", today: "Today's tree", done: "✓ Today's tree done", base: "/kpi" },
  rca: { unit: "cases solved", today: "Today's case", done: "✓ Today's case solved", base: "/rca" },
};

/** Product list for a card game (KPI trees or root-cause cases): today's pick, hard mode, search, stars per product. */
export default function KpiHub({ sections, slugs, names, game = "kpi" }: { sections: { section: string; items: Item[] }[]; slugs: string[]; names: Record<string, string>; game?: GameId }) {
  const L = LABELS[game];
  const [q, setQ] = useState("");
  const [p, setP] = useState<KpiProgress | null>(null);
  const [daily, setDaily] = useState<string | null>(null);
  const [hard, setHardState] = useState(false);
  useEffect(() => {
    setP(loadProgress(game));
    setDaily(dailySlug(game === "rca" ? [...slugs].reverse() : slugs));
    setHardState(isHard(game));
  }, [slugs, game]);
  const needle = q.trim().toLowerCase();
  const built = p ? Object.keys(p.trees).length : 0;
  const stars = p ? Object.values(p.trees).reduce((n, t) => n + t.stars, 0) : 0;
  const dailyDone = !!p && p.daily.last === today();
  const streak = p ? (dailyDone || isYesterday(p.daily.last) ? p.daily.streak : 0) : 0;

  return (
    <div className="kh">
      {daily && (
        <Link href={`${L.base}/${daily}`} className={`kh-daily ${dailyDone ? "done" : ""}`}>
          <span className="kh-daily-k">{dailyDone ? L.done : L.today}</span>
          <b>{names[daily]}</b>
          <span className="kh-daily-s">
            {streak > 0 ? `🔥 ${streak} day streak. ${dailyDone ? "Come back tomorrow." : "Keep it going."}` : `One new ${game === "kpi" ? "tree" : "case"} every day. Start your streak.`}
          </span>
          <span className="kh-daily-go">{dailyDone ? "Play again" : "Play now"} →</span>
        </Link>
      )}
      <div className="kh-me">
        <div><b>⭐ {p?.xp ?? 0}</b><span>points</span></div>
        <div><b>{built}/200</b><span>{L.unit}</span></div>
        <div><b>★ {stars}/600</b><span>stars</span></div>
      </div>
      <label className="kh-hard">
        <input type="checkbox" checked={hard} onChange={(e) => { setHard(e.target.checked, game); setHardState(e.target.checked); }} />
        <span><b>💪 Hard mode</b> Four cards instead of three, no hints, double points.</span>
      </label>
      <div className="kh-bar">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 200 products, e.g. Zepto" aria-label="Search products" />
        <Link className="btn" href={`${L.base}/random`}>🎲 Random</Link>
      </div>
      {sections.map((s) => {
        const items = s.items.filter((t) => !needle || t.company.toLowerCase().includes(needle));
        if (!items.length) return null;
        return (
          <section key={s.section} className="kh-sec">
            <h2>{s.section}</h2>
            <div className="kh-grid">
              {items.map((t) => {
                const sc = p?.trees[t.slug];
                return (
                  <Link key={t.slug} href={`${L.base}/${t.slug}`} className={`kh-item ${sc ? "done" : ""}`}>
                    <span>{t.company}</span>
                    <small className="kh-stars" aria-label={sc ? `${sc.stars} of 3 stars` : "Not played"}>
                      {[1, 2, 3].map((n) => <i key={n} className={sc && n <= sc.stars ? "on" : ""}>★</i>)}
                    </small>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function isYesterday(d: string) {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return d === y.toLocaleDateString("en-CA");
}
