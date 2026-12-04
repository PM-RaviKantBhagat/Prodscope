"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DAYS } from "@/lib/curriculum";
import MasteryGrid from "./MasteryGrid";
import SkillBars from "./SkillBars";
import { patternsOf, useLearn } from "./useLearn";

const KEY_STORAGE = "teardown.apiKey";

/** Your skills at the start vs now, the patterns the coach sees, and your daily scores. */
export default function ProgressView() {
  const s = useLearn();
  const [key, setKey] = useState("");
  useEffect(() => {
    try {
      setKey(localStorage.getItem(KEY_STORAGE) ?? "");
    } catch {}
  }, []);
  if (!s.ready) return null;
  const base = s.assess.baseline;
  const fin = s.assess.final;
  const pat = patternsOf(s);
  const scored = DAYS.map((d) => ({ d, r: s.coach[String(d.day)] })).filter((x) => x.r?.score);
  const done = Object.values(s.coach).filter((c) => c.done).length;

  return (
    <div className="pg">
      <section className="pg-sec">
        <div className="th-row"><h2>Nine thinking moves</h2><Link href="/proof">Publish your proof page →</Link></div>
        <p className="hint">Your level on each move, from coached reps in cases and drills. Tap one to drill it.</p>
        <MasteryGrid reps={s.reps} />
      </section>
      <section className="pg-sec">
        <h2>Your thinking skills</h2>
        {fin ? (
          <>
            <p className="hint">Day 30 compared with day 0. The faint line marks where you started.</p>
            <SkillBars now={fin.skills} before={base?.skills} />
          </>
        ) : base ? (
          <>
            <p className="hint">Your starting point from {new Date(base.at).toLocaleDateString()}. Take the graduation check after day 30 to see how far you&rsquo;ve come.</p>
            <SkillBars now={base.skills} />
            <p className="pg-focus"><b>Your first focus:</b> {base.focus}</p>
            {done >= 25 && <Link className="kg-next as-link" href="/graduate">Take the graduation check →</Link>}
          </>
        ) : (
          <p>You haven&rsquo;t taken the starting check yet. <Link href="/start">Take it now (5 minutes)</Link>.</p>
        )}
      </section>

      <section className="pg-sec">
        <h2>Patterns the coach sees</h2>
        {pat.total < 3 ? (
          <p className="hint">After a few days, the coach will show which gap shows up most often in your answers. That&rsquo;s the habit to work on.</p>
        ) : (
          <ul className="pg-pat">
            {pat.top.map((p) => (
              <li key={p.skill}>
                <span>{p.skill}</span>
                <span className="pg-pat-bar"><i style={{ width: `${(p.n / pat.total) * 100}%` }} /></span>
                <b>{p.n}×</b>
              </li>
            ))}
          </ul>
        )}
        {pat.total >= 3 && <p className="hint">How often each skill was your biggest gap, across {pat.total} answers.</p>}
      </section>

      <section className="pg-sec">
        <h2>Your daily scores</h2>
        {scored.length === 0 ? (
          <p className="hint">Your first answers on the <Link href="/path">path</Link> will show up here.</p>
        ) : (
          <div className="pg-days">
            {scored.map(({ d, r }) => (
              <Link key={d.day} href={`/path/${d.day}`} className="pg-day" title={`Day ${d.day}: ${d.title}`}>
                <i style={{ height: `${(r!.score / 5) * 100}%` }} className={r!.score >= 4 ? "good" : r!.score === 3 ? "mid" : "low"} />
                <small>{d.day}</small>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="pg-sec">
        <h2>Settings</h2>
        <label className="pg-key">
          <span>Your own free Gemini key (optional)</span>
          <span className="hint">The coach and voice clean-up use a shared free AI allowance. If it runs out, add your own key from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a>. It stays in this browser and is never synced.</span>
          <input
            value={key}
            placeholder="AIza..."
            onChange={(e) => {
              const k = e.target.value.trim();
              setKey(k);
              try {
                if (k) localStorage.setItem(KEY_STORAGE, k);
                else localStorage.removeItem(KEY_STORAGE);
              } catch {}
            }}
          />
        </label>
      </section>
    </div>
  );
}
