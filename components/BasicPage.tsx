"use client";

import Link from "next/link";
import { useState } from "react";
import { BASICS, basicBySlug } from "@/lib/basics";
import { BACKGROUNDS, type Background } from "@/lib/curriculum";
import { moveById } from "@/lib/moves";
import { celebrate } from "./celebrate";
import { addXp, useLearn } from "./useLearn";

/** One basic as a full page, with the bridge from the learner's background and a self-check. */
export default function BasicPage({ slug }: { slug: string }) {
  const s = useLearn();
  const b = basicBySlug(slug)!;
  const [reveal, setReveal] = useState(false);
  const bg = (s.background || "general") as Background;
  const i = BASICS.findIndex((x) => x.slug === slug);
  const next = BASICS[(i + 1) % BASICS.length];
  const read = s.ready && (s.done[`basic:${slug}`] ?? 0) > 0;
  return (
    <div className="bp">
      <h1 className="dr-title">{b.icon} {b.title}</h1>
      <p className="lede">{b.oneLine}</p>
      <section className="dr-card">
        {b.body.map((p) => <p key={p}>{p}</p>)}
        <div className="dr-bridge">
          <div className="dr-k">From your world{s.ready && s.background ? ` (${BACKGROUNDS.find((x) => x.id === bg)?.label})` : ""}</div>
          <p>{b.bridge[bg] ?? b.bridge.general}</p>
        </div>
        <div className="dr-example"><b>Example:</b> {b.example}</div>
        <div className="bc-check">
          <b>Quick check:</b> {b.check.q}
          {reveal ? (
            <>
              <p className="bc-ans">{b.check.a}</p>
              {!read ? <button className="kg-next" onClick={() => (addXp(5, `basic:${slug}`, 1), celebrate({ emoji: b.icon, count: 30 }))}>I got it (+5 XP)</button> : <p className="hint">✓ Learned</p>}
            </>
          ) : (
            <button className="btn ghost" onClick={() => setReveal(true)}>Think of your answer, then show mine</button>
          )}
        </div>
      </section>
      <div className="bp-use">
        <div className="dr-k">Use it now</div>
        {b.moves.map((m) => {
          const mv = moveById(m)!;
          return <Link key={m} className="th-card" href={`/drills/${m}`}><span className="th-i">{mv.icon}</span><span><small>Drill · 3 min</small><b>{mv.name}</b></span><span className="th-go">→</span></Link>;
        })}
        <Link className="btn ghost" href={`/basics/${next.slug}`}>Next basic: {next.icon} {next.title} →</Link>
      </div>
    </div>
  );
}
