"use client";

import Link from "next/link";
import { DAILY_GOAL, useLearn } from "./useLearn";

/** Header shortcut to today's lesson on the PM path, with the day streak and a dot until today's step is done. */
export default function StreakPill() {
  const s = useLearn();
  if (!s.ready) return <Link href="/path" className="streak-pill">🔥 Today</Link>;
  const todo = s.todayXp < DAILY_GOAL;
  return (
    <Link href="/path" className={`streak-pill ${todo ? "todo" : ""}`} title={todo ? `${s.todayXp} of ${DAILY_GOAL} XP today` : "Today's goal is done"}>
      🔥 {s.streak}<span className="sp-label"> Today</span>
    </Link>
  );
}
