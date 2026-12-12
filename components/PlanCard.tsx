"use client";

import type { Dispatch, SetStateAction } from "react";
import { bestPlan } from "@/lib/path/plan";
import type { Card } from "@/lib/path/schema";

type Plan = Extract<Card, { type: "plan" }>;

export const planTotals = (c: Plan, picks: number[]) => ({
  effort: picks.reduce((s, i) => s + c.items[i].effort, 0),
  impact: picks.reduce((s, i) => s + c.items[i].impact, 0),
});

/** Sprint planning: choose requests that fit the team's capacity and add up to the most impact. */
export default function PlanCard({ card, picks, setPicks, checked }: { card: Plan; picks: number[]; setPicks: Dispatch<SetStateAction<number | number[] | string | null>>; checked: boolean }) {
  const { effort, impact } = planTotals(card, picks);
  const over = effort > card.capacity;
  const best = checked ? bestPlan(card.items, card.capacity) : null;
  const pct = Math.min(100, Math.round((effort / card.capacity) * 100));

  return (
    <div className="lp-plan">
      <div className={`lp-plan-cap ${over ? "over" : ""}`} aria-live="polite">
        <span>Team capacity used: <b>{effort} / {card.capacity}</b> points</span>
        <span className="pth-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Capacity used"><i style={{ width: `${pct}%` }} /></span>
        {over ? <small>Over capacity: remove something to fit.</small> : <small>Total impact so far: {impact}</small>}
      </div>
      <div className="lp-opts" role="group" aria-label="Requests">
        {card.items.map((it, i) => {
          const on = picks.includes(i);
          const inBest = best?.picks.includes(i);
          const mark = checked && (inBest ? "good" : on ? "bad" : "");
          return (
            <button
              key={i}
              aria-pressed={on}
              disabled={checked}
              className={`lp-opt lp-plan-item ${on ? "on" : ""} ${mark || ""}`}
              onClick={() => setPicks((prev) => { const l = prev as number[]; return l.includes(i) ? l.filter((x) => x !== i) : [...l, i]; })}
            >
              <span className="lp-plan-text">
                <span>{on ? "☑" : "☐"} {it.text}</span>
                {it.note && <small>{it.note}</small>}
              </span>
              <span className="lp-plan-nums"><span>Effort {it.effort}</span><span>Impact {it.impact}</span></span>
              {mark === "good" && <span className="lp-tag">✓ In best plan</span>}
            </button>
          );
        })}
      </div>
      {best && <p className="lp-note">Your plan: impact {impact} for {effort} points. Best possible: impact {best.impact} within {card.capacity} points.</p>}
    </div>
  );
}
