"use client";

import type { StepFeedback } from "@/lib/ai";
import { basicBySlug } from "@/lib/basics";
import BasicCard from "./BasicCard";

export const verdictOf = (score: number) => (score >= 4 ? "pass" : score === 3 ? "almost" : "retry");
const LABEL = { pass: "Strong step", almost: "Almost there", retry: "Not yet" } as const;

/** The coach's verdict on one step: score, what worked, the gap, a nudge and a basic to read. */
export default function StepFeedbackView({ f, background }: { f: Pick<StepFeedback, "score" | "good" | "missing" | "nudge" | "basic">; background: string }) {
  const v = verdictOf(f.score);
  const basic = f.score <= 3 && f.basic && f.basic !== "none" ? basicBySlug(f.basic) : undefined;
  return (
    <div className={`sf ${v}`}>
      <div className="sf-top">
        <span className="sf-score">{f.score}<small>/5</small></span>
        <div>
          <b>{LABEL[v]}</b>
          <div className="sf-dots" aria-label={`${f.score} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= f.score ? "on" : ""} />)}</div>
        </div>
      </div>
      {f.good && <p className="sf-good">👍 {f.good}</p>}
      {f.missing && <p className="sf-miss"><b>The gap:</b> {f.missing}</p>}
      {f.nudge && <p className="dr-nudge">🤔 {f.nudge}</p>}
      {basic && (
        <div className="sf-basic">
          <div className="dr-k">Missing a basic? 2-minute read</div>
          <BasicCard basic={basic} background={background} />
        </div>
      )}
    </div>
  );
}
