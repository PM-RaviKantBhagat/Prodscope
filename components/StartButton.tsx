"use client";

import Link from "next/link";
import { useLearn } from "./useLearn";

/** The one main call to action: start, or continue where you left off. */
export default function StartButton() {
  const s = useLearn();
  const done = Object.values(s.coach).filter((c) => c.done).length;
  if (s.ready && (s.pathStart || s.assess.baseline)) {
    return <Link className="btn h-start" href="/path">{done ? `Continue: day ${Math.min(30, done + 1)} →` : "Continue your path →"}</Link>;
  }
  return <Link className="btn h-start" href="/start">Start day 1, free →</Link>;
}
