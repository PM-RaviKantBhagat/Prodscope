"use client";

import Link from "next/link";
import { LEVELS, MOVES, masteryOf } from "@/lib/moves";
import type { Rep } from "@/lib/moves";

/** The nine thinking moves with the learner's level on each. */
export default function MasteryGrid({ reps, compact = false }: { reps: Rep[]; compact?: boolean }) {
  return (
    <div className={`mg stagger ${compact ? "compact" : ""}`}>
      {MOVES.map((m) => {
        const x = masteryOf(reps, m.id);
        return (
          <Link key={m.id} href={`/drills/${m.id}`} className={`mg-item l${x.level}`}>
            <span className="mg-i" aria-hidden="true">{m.icon}</span>
            <b>{m.name}</b>
            <span className="mg-lvl">{LEVELS[x.level].name}{x.reps ? ` · ${x.reps} rep${x.reps === 1 ? "" : "s"}` : ""}</span>
            <span className="mg-bar"><i style={{ width: `${(x.level === 3 ? 1 : (x.level + x.progress) / 3) * 100}%` }} /></span>
          </Link>
        );
      })}
    </div>
  );
}
