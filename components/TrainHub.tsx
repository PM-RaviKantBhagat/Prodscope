"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { basicBySlug } from "@/lib/basics";
import { CASES } from "@/lib/cases";
import { DAYS } from "@/lib/curriculum";
import { LEVELS, masteryOf, moveById, weakestMove } from "@/lib/moves";
import CountUp from "./CountUp";
import MasteryGrid from "./MasteryGrid";
import Tilt3D from "./Tilt3D";
import { sessionInfo } from "./trainApi";
import { DAILY_GOAL, useLearn } from "./useLearn";
import { useAccount } from "./useAccount";

/** The training home: what to do next, your level on each move, and today's progress. */
export default function TrainHub() {
  const s = useLearn();
  const acct = useAccount();
  const [session, setSession] = useState({ combo: 0, reps: 0 });
  useEffect(() => setSession(sessionInfo()), []);
  if (!s.ready) return <div className="kg-loading">Loading your training…</div>;

  const inProgress = CASES.find((c) => s.cases[c.slug] && !s.cases[c.slug].done && s.cases[c.slug].current > 0);
  const nextCase = inProgress ?? CASES.find((c) => !s.cases[c.slug]?.done);
  const weak = moveById(weakestMove(s.reps))!;
  const wm = masteryOf(s.reps, weak.id);
  const basic = basicBySlug(weak.basics[0]);
  const nextDay = DAYS.find((d) => !s.coach[String(d.day)]?.done);
  const solved = CASES.filter((c) => s.cases[c.slug]?.done).length;
  const goalPct = Math.min(100, Math.round((s.todayXp / DAILY_GOAL) * 100));
  const newbie = !s.reps.length && !Object.keys(s.cases).length;

  return (
    <div className="th">
      <section className="th-today">
        <div>
          <div className="dr-k">Today</div>
          <b><CountUp value={s.todayXp} /> XP</b> <span className="hint">of {DAILY_GOAL} daily goal{goalPct >= 100 ? " ✓" : ""}</span>
          <span className="mg-bar"><i style={{ width: `${goalPct}%` }} /></span>
        </div>
        <div className="th-stats">
          <span><span className="flame">🔥</span> <b>{s.streak}</b> day streak</span>
          <span>🧠 <b>{s.reps.length}</b> reps</span>
          <span>🧩 <b>{solved}/{CASES.length}</b> cases</span>
          {session.reps > 0 && <span>⚡ <b>{session.reps}</b> this session</span>}
        </div>
      </section>

      {acct.ready && !acct.user && s.reps.length >= 3 && (
        <Link href="/signup?next=/train" className="th-save">
          <span aria-hidden="true">💾</span>
          <span><b>Save your {s.reps.length} reps.</b> Your progress lives only in this browser. Create a free account to keep it on every device.</span>
          <span className="th-go">→</span>
        </Link>
      )}

      {newbie && (
        <div className="th-welcome">
          <b>How this works:</b> every PM case is made of nine thinking moves. Cases train them together, step by step, with a coach checking each step. Drills train one move at a time on any of 200 real products. Start with a case.
        </div>
      )}

      <section className="th-next stagger">
        <div className="dr-k">Up next</div>
        {nextCase && (
          <Tilt3D max={6}><Link href={`/cases/${nextCase.slug}`} className="th-card main">
            <span className="th-i">{nextCase.icon}</span>
            <span>
              <small>{inProgress ? "Continue your case" : "Solve a case"} · {nextCase.minutes} min</small>
              <b>{nextCase.title}</b>
              <span>{nextCase.company}: {nextCase.skills}</span>
            </span>
            <span className="th-go">→</span>
          </Link></Tilt3D>
        )}
        <Link href={`/drills/${weak.id}`} className="th-card">
          <span className="th-i">{weak.icon}</span>
          <span>
            <small>Drill your weakest move · 3 min a rep</small>
            <b>{weak.name}</b>
            <span>Level {LEVELS[wm.level].name}. {weak.short}</span>
          </span>
          <span className="th-go">→</span>
        </Link>
        {s.due.length > 0 && (
          <Link href="/path#review" className="th-card">
            <span className="th-i">🔁</span>
            <span>
              <small>Review · 1 min each</small>
              <b>{s.due.length} thing{s.due.length === 1 ? "" : "s"} to remember</b>
              <span>Your past gaps, back at the right time so they stick.</span>
            </span>
            <span className="th-go">→</span>
          </Link>
        )}
        {nextDay && (
          <Link href={`/path/${nextDay.day}`} className="th-card">
            <span className="th-i">📅</span>
            <span>
              <small>30-day path · Day {nextDay.day}</small>
              <b>{nextDay.title}</b>
              <span>One idea from your world, one question, coached.</span>
            </span>
            <span className="th-go">→</span>
          </Link>
        )}
        {basic && (
          <Link href={`/basics/${basic.slug}`} className="th-card">
            <span className="th-i">{basic.icon}</span>
            <span>
              <small>Basic behind your weakest move · 2 min</small>
              <b>{basic.title}</b>
              <span>{basic.oneLine}</span>
            </span>
            <span className="th-go">→</span>
          </Link>
        )}
      </section>

      <section>
        <div className="th-row"><div className="dr-k">Your nine thinking moves</div><Link href="/proof" className="hint">Your proof page →</Link></div>
        <MasteryGrid reps={s.reps} />
      </section>
    </div>
  );
}
