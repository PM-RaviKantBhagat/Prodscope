"use client";

import Link from "next/link";
import { DAYS, WEEKS } from "@/lib/curriculum";
import Reminder from "./Reminder";
import ReviewQueue from "./ReviewQueue";
import ShareBar from "./ShareBar";
import { patternsOf, startPath, today, useLearn } from "./useLearn";

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00`) - Date.parse(`${a}T00:00:00`)) / 86_400_000);
}

/** The 30-day apprenticeship: today's day, the weeks, reviews and the coach's view of your patterns. */
export default function PathView() {
  const s = useLearn();
  if (!s.ready) return <div className="kg-loading">Loading your path…</div>;

  const isDone = (n: number) => !!s.coach[String(n)]?.done;
  const started = !!s.pathStart;
  const unlocked = started ? Math.min(30, daysBetween(s.pathStart, today()) + 1) : 1;
  const doneCount = DAYS.filter((d) => isDone(d.day)).length;
  const current = DAYS.find((d) => !isDone(d.day)) ?? DAYS[DAYS.length - 1];
  const ahead = current.day > unlocked;
  const doneToday = s.todayTasks.includes("path");
  const pat = patternsOf(s);
  const hasBaseline = !!s.assess.baseline;

  return (
    <div className="pv">
      <div className="pv-top">
        <div>
          <div className="eyebrow">Your 30-day apprenticeship</div>
          <h1>Think like a PM.</h1>
          <p className="lede">One day at a time: an idea from your own world, your answer out loud, honest coaching, and a retry. Every seventh day is real fieldwork.</p>
        </div>
        <div className="wo-ring big" style={{ "--p": doneCount / 30 } as React.CSSProperties} aria-label={`${doneCount} of 30 days done`}>
          <b>{doneCount}<small>/30</small></b>
        </div>
      </div>
      <div className="wo-stats">
        <span className={`wo-pill ${s.streak > 0 ? "hot" : ""}`}>🔥 {s.streak} day streak</span>
        <span className="wo-pill" title="A missed day won't break your streak while you have freezes left">🧊 {s.freezesLeft} streak freezes</span>
      </div>

      {!hasBaseline && (
        <div className="pv-start">
          <b>Start with a 5-minute check of where you are today.</b> Three spoken questions, graded honestly. On day 30 you&rsquo;ll compare.
          <Link className="kg-next as-link" href="/start">Take the starting check →</Link>
        </div>
      )}

      {s.due.length > 0 && <div id="review"><ReviewQueue items={s.due.slice(0, 6)} /></div>}

      <div className="pv-today">
        <div className="pv-today-k">
          {doneCount === 30 ? "All 30 days done" : doneToday && ahead ? `Today's step is done. Day ${current.day} unlocks tomorrow.` : `Today · Day ${current.day} of 30 · about ${current.minutes} min`}
        </div>
        <h2>{current.fieldwork ? "Fieldwork: " : ""}{current.title}</h2>
        <p>{current.ask}</p>
        {pat.total >= 3 && pat.top[0] && <p className="pv-pattern">🧭 Your most common gap so far: <b>{pat.top[0].skill}</b> ({pat.top[0].n} of {pat.total} answers).</p>}
        <div className="pv-links">
          <Link className="wo-btn as-link" href={`/path/${current.day}`} onClick={() => !started && startPath()}>
            {doneToday && ahead ? `Practise ahead: day ${current.day}` : s.coach[String(current.day)]?.answer ? `Continue day ${current.day} →` : `Start day ${current.day} →`}
          </Link>
        </div>
      </div>

      <div className="pv-weeks">
        {WEEKS.map((w) => {
          const days = DAYS.filter((d) => d.week === w.n);
          const n = days.filter((d) => isDone(d.day)).length;
          return (
            <section key={w.n} className="pv-week">
              <div className="pv-week-h">
                <div><b>Week {w.n}: {w.title}</b><small>{w.goal}</small></div>
                <span>{n}/{days.length}</span>
              </div>
              <ol className="pv-days">
                {days.map((d) => {
                  const done = isDone(d.day);
                  const rec = s.coach[String(d.day)];
                  const locked = !done && d.day > unlocked && d.day !== current.day;
                  return (
                    <li key={d.day} className={`pv-day ${done ? "done" : ""} ${locked ? "locked" : ""} ${d.day === current.day ? "cur" : ""}`}>
                      <Link className="pv-day-h" href={`/path/${d.day}`}>
                        <span className="pv-dot" aria-hidden="true">{done ? "✓" : locked ? "🔒" : d.day}</span>
                        <span className="pv-day-t">Day {d.day}: {d.fieldwork ? "🧪 " : ""}{d.title}</span>
                        <small>{done && rec?.score ? `${rec.score}/5` : `${d.minutes} min`}</small>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>

      <div className="pv-extras">
        <Reminder />
        {doneCount > 0 && <ShareBar p={{ k: "path", s: String(doneCount) }} label="Share your progress" />}
        <p className="hint">Want to see your skills and patterns? <Link href="/my">Open your progress</Link>.</p>
      </div>
    </div>
  );
}
