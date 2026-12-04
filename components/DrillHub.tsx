"use client";

import Link from "next/link";
import { LEVELS, MOVES, masteryOf, weakestMove } from "@/lib/moves";
import { useLearn } from "./useLearn";

/** The nine moves to drill, with level and a pick for the weakest. */
export default function DrillHub() {
  const s = useLearn();
  const weak = s.ready ? weakestMove(s.reps) : null;
  return (
    <div className="dh stagger">
      {MOVES.map((m) => {
        const x = masteryOf(s.reps, m.id);
        return (
          <Link key={m.id} href={`/drills/${m.id}`} className={`dh-item l${x.level} ${weak === m.id ? "weak" : ""}`}>
            <span className="dh-i" aria-hidden="true">{m.icon}</span>
            <span className="dh-main">
              <b>{m.name}</b>
              <span>{m.short}</span>
              <span className="mg-lvl">{LEVELS[x.level].name}{x.reps ? ` · ${x.reps} rep${x.reps === 1 ? "" : "s"} · avg ${x.avg}` : ""}{weak === m.id ? " · 👈 practise this next" : ""}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
