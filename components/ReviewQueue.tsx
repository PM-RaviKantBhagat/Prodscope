"use client";

import { useState } from "react";
import { addXp, gradeReview, type ReviewItem } from "./useLearn";

/** Things the learner got wrong before, brought back after 1, 3 and 7 days until they stick. */
export default function ReviewQueue({ items: initial }: { items: ReviewItem[] }) {
  const [items] = useState(initial);
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const r = items[i];
  if (!r) return <div className="wo-review done">✓ Reviews done for today.</div>;
  const grade = (knew: boolean) => {
    gradeReview(r.id, knew);
    if (knew) addXp(5);
    setShow(false);
    setI(i + 1);
  };
  return (
    <section className="wo-review">
      <div className="wo-review-k">🔁 Quick review: {items.length - i} thing{items.length - i > 1 ? "s" : ""} to remember</div>
      <p className="wo-qtext">{r.q}</p>
      {!show ? (
        <button className="wo-btn" onClick={() => setShow(true)}>Think first, then show the answer</button>
      ) : (
        <>
          <p><b>{r.a}</b></p>
          {r.why && <p className="hint">{r.why}</p>}
          <div className="wo-grade">
            <button className="ghost" onClick={() => grade(false)}>Still unsure</button>
            <button onClick={() => grade(true)}>Got it</button>
          </div>
        </>
      )}
    </section>
  );
}
