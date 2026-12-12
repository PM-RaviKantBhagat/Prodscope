"use client";

import type { Dispatch, SetStateAction } from "react";
import type { Card } from "@/lib/path/schema";

type Estimate = Extract<Card, { type: "estimate" }>;

/** Indian-style number words: 2.4 crore, 3.5 lakh, 12,400. */
export function fmtIN(n: number): string {
  const r = (x: number) => String(Number(x.toPrecision(3)));
  if (n >= 1e7) return `${r(n / 1e7)} crore`;
  if (n >= 1e5) return `${r(n / 1e5)} lakh`;
  if (n >= 100) return Math.round(n).toLocaleString("en-IN");
  return r(n);
}

export const estimateOf = (c: Estimate, picks: number[]) => c.steps.reduce((p, s, i) => p * (picks[i] >= 0 ? s.options[picks[i]].value : 1), 1);

/** Where a value sits on a log scale from a tenth of the low end to ten times the high end, as 0-100. */
const pos = (v: number, lo: number, hi: number) => {
  const a = Math.log10(lo / 10);
  const b = Math.log10(hi * 10);
  return Math.max(0, Math.min(100, ((Math.log10(v) - a) / (b - a)) * 100));
};

/** An estimate: one assumption per step, multiplied live, then checked against a realistic range. */
export default function EstimateCard({ card, picks, setPicks, checked }: { card: Estimate; picks: number[]; setPicks: Dispatch<SetStateAction<number | number[] | string | null>>; checked: boolean }) {
  const allPicked = picks.every((p) => p >= 0);
  const value = estimateOf(card, picks);
  const [lo, hi] = card.range;

  return (
    <div className="lp-est">
      <ol className="lp-est-steps">
        {card.steps.map((s, i) => (
          <li key={i}>
            <span className="lp-est-label">{i + 1}. {s.label}</span>
            <span className="lp-seg" role="radiogroup" aria-label={s.label}>
              {s.options.map((o, k) => {
                const on = picks[i] === k;
                const mark = checked && (o.grade === "best" ? "good" : on ? (o.grade === "okay" ? "close" : "bad") : "");
                return (
                  <button
                    key={k}
                    role="radio"
                    aria-checked={on}
                    disabled={checked}
                    className={`${on ? "on" : ""} ${mark || ""}`}
                    onClick={() => setPicks((prev) => (prev as number[]).map((v, j) => (j === i ? k : v)))}
                  >
                    {o.text}{mark === "good" ? " ✓" : mark === "bad" ? " ✗" : mark === "close" ? " ≈" : ""}
                  </button>
                );
              })}
            </span>
            {checked && picks[i] >= 0 && s.options[picks[i]].grade !== "best" && <small className="lp-est-why">{s.options[picks[i]].why}</small>}
          </li>
        ))}
      </ol>
      <div className="lp-est-total" aria-live="polite">
        {allPicked ? <>Your estimate: <b>{fmtIN(value)}</b> {card.unit}</> : <span className="lp-note">Pick an assumption for every step to see your estimate.</span>}
      </div>
      {checked && allPicked && (
        <div className="lp-est-meter" aria-label={`Realistic range ${fmtIN(lo)} to ${fmtIN(hi)} ${card.unit}; your estimate ${fmtIN(value)}`}>
          <div className="lp-est-track">
            <span className="lp-est-band" style={{ left: `${pos(lo, lo, hi)}%`, width: `${pos(hi, lo, hi) - pos(lo, lo, hi)}%` }} />
            <span className="lp-est-pin" style={{ left: `${pos(value, lo, hi)}%` }} />
          </div>
          <div className="lp-est-scale"><span>Too low</span><span>Realistic: {fmtIN(lo)} to {fmtIN(hi)}</span><span>Too high</span></div>
        </div>
      )}
    </div>
  );
}
