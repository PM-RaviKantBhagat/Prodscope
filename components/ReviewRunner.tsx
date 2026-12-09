"use client";

import Link from "next/link";
import { useState } from "react";
import { addXp, gradeReview, useLearn } from "./useLearn";

/** Spaced review: cards missed in lessons come back after 1, 3 and 7 days until they stick. */
export default function ReviewRunner() {
  const s = useLearn();
  const [shown, setShown] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  if (!s.ready) return <div className="lp-skel" aria-busy="true" />;
  const item = s.due[0];

  if (!item) {
    return (
      <div className="rv-empty">
        <b>{doneCount > 0 ? `Nice work: ${doneCount} card${doneCount === 1 ? "" : "s"} reviewed.` : "Nothing to review today."}</b>
        <p>Cards you miss in lessons come back here after 1, 3 and 7 days.</p>
        <Link className="btn" href="/path">Back to the path</Link>
      </div>
    );
  }

  const answer = (knew: boolean) => {
    gradeReview(item.id, knew);
    addXp(2);
    setDoneCount((n) => n + 1);
    setShown(false);
  };

  return (
    <div className="rv">
      <div className="lp-eyebrow">{s.due.length} left · from &ldquo;{item.from}&rdquo;</div>
      <h2 className="lp-prompt">{item.q}</h2>
      {!shown ? (
        <>
          <p className="lp-hint">Answer it in your head first, then check.</p>
          <div className="lp-bar"><button className="btn" onClick={() => setShown(true)} autoFocus>Show answer</button></div>
        </>
      ) : (
        <>
          <div className="lp-teach"><span aria-hidden="true">✓</span><div><p><b>{item.a}</b></p>{item.why && <p>{item.why}</p>}</div></div>
          <div className="lp-bar rv-grade">
            <button className="btn ghost" onClick={() => answer(false)}>I forgot</button>
            <button className="btn" onClick={() => answer(true)}>I knew it</button>
          </div>
        </>
      )}
    </div>
  );
}
