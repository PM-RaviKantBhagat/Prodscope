"use client";

import type { Dispatch, SetStateAction } from "react";
import type { Card } from "@/lib/path/schema";

type Threshold = Extract<Card, { type: "threshold" }>;

/** Slide a model's threshold and watch two numbers trade off; pick the setting that fits the scenario. */
export default function ThresholdCard({ card, value, setValue, checked }: { card: Threshold; value: number | null; setValue: Dispatch<SetStateAction<number | number[] | string | null>>; checked: boolean }) {
  const mid = Math.floor((card.points.length - 1) / 2);
  const i = value ?? mid;
  const p = card.points[i];
  const [lo, hi] = card.accept;

  return (
    <div className="lp-th">
      <label className="lp-th-label" htmlFor="th-slider">
        Model setting: <b>{p.label}</b>
      </label>
      <input
        id="th-slider"
        className="lp-th-slider"
        type="range"
        min={0}
        max={card.points.length - 1}
        step={1}
        value={i}
        disabled={checked}
        onChange={(e) => setValue(Number(e.target.value))}
        aria-valuetext={`${p.label}: ${card.good} ${p.good}%, ${card.bad} ${p.bad}%`}
      />
      <div className="lp-th-ends"><span>More lenient</span><span>Stricter</span></div>
      {checked && (
        <div className="lp-th-ticks" aria-hidden="true">
          {card.points.map((_, k) => <i key={k} className={k >= lo && k <= hi ? "ok" : ""} />)}
        </div>
      )}
      <div className="lp-th-bars" aria-live="polite">
        <div>
          <span>{card.good}</span>
          <span className="pth-bar"><i style={{ width: `${p.good}%` }} /></span>
          <b>{p.good}%</b>
        </div>
        <div className="bad">
          <span>{card.bad}</span>
          <span className="pth-bar"><i style={{ width: `${p.bad}%` }} /></span>
          <b>{p.bad}%</b>
        </div>
      </div>
      {value === null && !checked && <p className="lp-note">Move the slider to choose a setting.</p>}
      {checked && <p className="lp-note">Settings that fit this situation: {card.points[lo].label}{hi > lo ? ` to ${card.points[hi].label}` : ""} (marked green above).</p>}
    </div>
  );
}
