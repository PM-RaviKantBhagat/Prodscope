"use client";

import Link from "next/link";
import { lessonKey, type StageView } from "@/lib/path/shared";
import { DAILY_GOAL, useLearn } from "./useLearn";

/** The Duolingo-style path: every stage and segment, with written lessons as nodes that unlock in order. */
export default function PathMap({ stages }: { stages: StageView[] }) {
  const s = useLearn();
  const order = stages.flatMap((st) => st.segments.flatMap((sg) => sg.units.flatMap((u) => u.lessons)));
  const isDone = (id: string) => (s.done[lessonKey(id)] ?? 0) > 0;
  const current = order.find((l) => !isDone(l.id)) ?? null;
  const unlocked = (id: string) => {
    const i = order.findIndex((l) => l.id === id);
    return i <= 0 || isDone(order[i - 1].id);
  };
  const doneCount = order.filter((l) => isDone(l.id)).length;
  const goalPct = Math.min(100, Math.round((s.todayXp / DAILY_GOAL) * 100));

  return (
    <div className="pth">
      <div className="pth-stats" aria-live="polite">
        <div><b>🔥 {s.ready ? s.streak : "–"}</b><span>day streak</span></div>
        <div>
          <b>{s.ready ? s.todayXp : 0} / {DAILY_GOAL} XP</b>
          <span className="pth-bar" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Today's goal"><i style={{ width: `${goalPct}%` }} /></span>
        </div>
        <div><b>{doneCount} / {order.length}</b><span>lessons done</span></div>
        {s.ready && s.due.length > 0 && (
          <Link href="/path/review" className="pth-review">🔁 Review {s.due.length} card{s.due.length === 1 ? "" : "s"}</Link>
        )}
      </div>

      {current && (
        <div className="pth-next">
          <div>
            <small>{doneCount === 0 ? "Start here" : "Up next"}</small>
            <b>{current.title}</b>
            <span>{current.unit} · {current.cards} cards · about 5 min</span>
          </div>
          <Link className="btn" href={`/path/${current.id}`}>{doneCount === 0 ? "Start lesson" : "Continue"}</Link>
        </div>
      )}
      {!current && order.length > 0 && s.ready && (
        <div className="pth-next"><div><b>You&rsquo;ve finished every lesson written so far.</b><span>New units are added often. Replay any lesson to sharpen it, or review your mistakes.</span></div></div>
      )}

      {stages.map((st) => (
        <section key={st.n} className="pth-stage">
          <h2><span>Stage {st.n}</span> {st.title}</h2>
          <p className="pth-goal">{st.goal}</p>
          {st.segments.map((sg) => {
            const written = sg.units.some((u) => u.lessons.length > 0);
            return (
              <div key={sg.n} className={`pth-seg ${written ? "" : "soon"}`}>
                <div className="pth-seg-head">
                  <span className="pth-seg-i" aria-hidden="true">{sg.icon}</span>
                  <div>
                    <b>{sg.n}. {sg.title}</b>
                    <span>{sg.goal}</span>
                  </div>
                  {!written && <em>Coming soon</em>}
                </div>
                {written && sg.units.map((u) => (
                  <div key={u.id} className="pth-unit">
                    <div className="pth-unit-t">{u.title}{u.lessons.length === 0 && <em> · coming soon</em>}</div>
                    {u.lessons.length > 0 && (
                      <ol className="pth-nodes">
                        {u.lessons.map((l, i) => {
                          const done = isDone(l.id);
                          const open = unlocked(l.id);
                          const stars = s.done[lessonKey(l.id)] ?? 0;
                          const state = done ? "done" : current?.id === l.id ? "current" : open ? "open" : "locked";
                          const label = `${l.title}: ${done ? `done, ${stars} of 3 stars` : state === "locked" ? "locked" : "not started"}`;
                          return (
                            <li key={l.id} className={`pth-node ${state}`} style={{ ["--off" as string]: `${[0, 36, 56, 36, 0][i % 5]}px` }}>
                              {open || done ? (
                                <Link href={`/path/${l.id}`} aria-label={label}>
                                  <span className="pth-dot" aria-hidden="true">{done ? "✓" : state === "current" ? "▶" : i + 1}</span>
                                  <span className="pth-name">{l.title}{done && <small aria-hidden="true">{"★".repeat(stars)}{"☆".repeat(3 - stars)}</small>}</span>
                                </Link>
                              ) : (
                                <span aria-label={label}>
                                  <span className="pth-dot" aria-hidden="true">🔒</span>
                                  <span className="pth-name">{l.title}</span>
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                ))}
                {!written && <ul className="pth-plan">{sg.units.map((u) => <li key={u.id}>{u.title}</li>)}</ul>}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
