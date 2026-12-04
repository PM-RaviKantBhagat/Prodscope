"use client";

import Link from "next/link";
import { CASES } from "@/lib/cases";
import { moveById } from "@/lib/moves";
import { useLearn } from "./useLearn";

/** All cases, with the learner's status on each. */
export default function CaseList() {
  const s = useLearn();
  return (
    <div className="cl stagger">
      {CASES.map((c) => {
        const r = s.ready ? s.cases[c.slug] : undefined;
        const status = r?.done ? `Solved · best ${(r.best ?? 0).toFixed(1)}/5` : r && r.current > 0 ? `In progress · step ${r.current + 1} of ${c.steps.length}` : "Not started";
        return (
          <Link key={c.slug} href={`/cases/${c.slug}`} className={`cl-item ${r?.done ? "done" : r?.current ? "doing" : ""}`}>
            <span className="cl-icon" aria-hidden="true">{c.icon}</span>
            <span className="cl-main">
              <span className="cl-top"><small className={`cl-lvl ${c.level.toLowerCase()}`}>{c.level}</small><small>{c.minutes} min</small></span>
              <b>{c.title}</b>
              <span className="cl-sub">{c.company}: {c.like}</span>
              <span className="cl-moves">{c.steps.map((x) => moveById(x.move)!.icon).join(" ")}</span>
              <span className="cl-status">{status}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
