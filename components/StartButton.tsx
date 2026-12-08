"use client";

import Link from "next/link";
import { useLearn } from "./useLearn";

/** The one main call to action: start, or continue where you left off. */
export default function StartButton() {
  const s = useLearn();
  if (s.ready && (s.pathStart || s.assess.baseline || s.reps.length)) {
    return <Link className="btn h-start" href="/cases">Continue practising →</Link>;
  }
  return <Link className="btn h-start" href="/start">Start free →</Link>;
}
