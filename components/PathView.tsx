"use client";

import Link from "next/link";
import { useState } from "react";
import Reminder from "./Reminder";
import ShareBar from "./ShareBar";
import { PATH, WEEKS, type PathDay } from "@/lib/path";
import { addXp, progressKeys, readinessOf, startPath, tickPathDay, today, useLearn } from "./useLearn";

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00`) - Date.parse(`${a}T00:00:00`)) / 86_400_000);
}

export default function PathView() {
  const s = useLearn();
  const [open, setOpen] = useState<number | null>(null);
  if (!s.ready) return <div className="kg-loading">Loading your path…</div>;

  const keys = progressKeys(s);
  const isDone = (d: PathDay) => !!s.done[`path:${d.day}`] || (!!d.auto && d.auto.some((a) => keys.some((k) => k.startsWith(a))));
  const started = !!s.pathStart;
  const unlocked = started ? Math.min(30, daysBetween(s.pathStart, today()) + 1) : 1;
  const doneCount = PATH.filter(isDone).length;
  const current = PATH.find((d) => d.day <= unlocked && !isDone(d)) ?? PATH[Math.min(unlocked, 30) - 1];
  const ready = readinessOf(s);

  function tick(d: PathDay) {
    const on = !s.done[`path:${d.day}`];
    tickPathDay(d.day, on);
    if (on) addXp(10);
  }

  return (
    <div className="pv">
      <div className="pv-top">
        <div>
          <div className="eyebrow">Your 30-day PM path</div>
          <h1>Think like a PM in 30 days.</h1>
          <p className="lede">15 to 25 minutes a day. Weeks 1 and 2 build product thinking from first principles. Weeks 3 and 4 turn it into interview answers. Built for people coming from hotels, sales, ops, support and other non-tech jobs.</p>
        </div>
        <div className="wo-ring big" style={{ "--p": doneCount / 30 } as React.CSSProperties} aria-label={`${doneCount} of 30 days done`}>
          <b>{doneCount}<small>/30</small></b>
        </div>
      </div>

      {!started ? (
        <div className="pv-start">
          <b>A new day unlocks every day.</b> Miss a day and nothing breaks: just pick up where you left off. Your streak survives up to {2} missed days.
          <button className="kg-next" onClick={() => startPath()}>Start day 1 today →</button>
        </div>
      ) : (
        <div className="pv-today">
          <div className="pv-today-k">{isDone(current) ? `Day ${current.day} done. Day ${Math.min(30, unlocked + 1)} unlocks tomorrow.` : `Today · Day ${current.day} of 30 · about ${current.minutes} min`}</div>
          <h2>{current.title}</h2>
          <p>{current.why}</p>
          <p className="pv-task"><b>Your task:</b> {current.task}</p>
          <div className="pv-links">
            {current.links.map((l) => <Link key={l.href} className="wo-btn as-link" href={l.href}>{l.label} →</Link>)}
            {!current.auto && !isDone(current) && <button className="ghost" onClick={() => tick(current)}>I did it · +10</button>}
          </div>
          {current.auto && !isDone(current) && <p className="hint">This day ticks itself off when you finish the task.</p>}
        </div>
      )}

      <div className="pv-weeks">
        {WEEKS.map((w) => {
          const days = PATH.filter((d) => d.week === w.n);
          const n = days.filter(isDone).length;
          return (
            <section key={w.n} className="pv-week">
              <div className="pv-week-h">
                <div><b>Week {w.n}: {w.title}</b><small>{w.goal}</small></div>
                <span>{n}/{days.length}</span>
              </div>
              <ol className="pv-days">
                {days.map((d) => {
                  const done = isDone(d);
                  const locked = d.day > unlocked;
                  const isOpen = open === d.day;
                  return (
                    <li key={d.day} className={`pv-day ${done ? "done" : ""} ${locked ? "locked" : ""} ${started && d.day === current.day ? "cur" : ""}`}>
                      <button className="pv-day-h" onClick={() => setOpen(isOpen ? null : d.day)} aria-expanded={isOpen}>
                        <span className="pv-dot" aria-hidden="true">{done ? "✓" : locked ? "🔒" : d.day}</span>
                        <span className="pv-day-t">Day {d.day}: {d.title}</span>
                        <small>{d.minutes} min</small>
                      </button>
                      {isOpen && (
                        <div className="pv-day-b">
                          <p>{d.why}</p>
                          <p className="pv-task"><b>Task:</b> {d.task}</p>
                          {locked ? (
                            <p className="hint">Unlocks on day {d.day}. You can still peek and practise ahead.</p>
                          ) : null}
                          <div className="pv-links">
                            {d.links.map((l) => <Link key={l.href} className="wo-btn as-link small" href={l.href}>{l.label}</Link>)}
                            {!d.auto && !locked && <button className="ghost" onClick={() => tick(d)}>{s.done[`path:${d.day}`] ? "Undo" : "I did it · +10"}</button>}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>

      {started && (
        <div className="pv-extras">
          <Reminder />
          {doneCount > 0 && <ShareBar p={{ k: "path", s: String(doneCount) }} label="Share your progress" />}
        </div>
      )}

      <section className="pv-ready" id="readiness">
        <div className="pv-ready-h">
          <div>
            <h2>Interview readiness</h2>
            <p className="hint">Based on what you&rsquo;ve actually done and how your mock interviews were scored. It rises as you practise each round type.</p>
          </div>
          <b className="pv-ready-n">{ready.overall}%</b>
        </div>
        <div className="pv-skills">
          {ready.skills.map((k) => (
            <Link key={k.id} href={k.href} className="pv-skill">
              <div className="iv-skill-top"><span>{k.name}</span><b>{k.value}%</b></div>
              <div className="iv-bar"><i style={{ width: `${k.value}%` }} className={k.value >= 70 ? "good" : k.value >= 35 ? "mid" : "low"} /></div>
              <small>{k.how} →</small>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
