"use client";

import Link from "next/link";
import { useLearn } from "./useLearn";

/** Header shortcut to today's workout, with the day streak and a dot until today's workout is done. */
export default function StreakPill() {
  const s = useLearn();
  if (!s.ready) return <Link href="/today" className="streak-pill">🔥 Today</Link>;
  const todo = !s.todayTasks.includes("bonus");
  return (
    <Link href="/today" className={`streak-pill ${todo ? "todo" : ""}`} title={todo ? "Today's 10-minute workout is waiting" : "Today's workout is done"}>
      🔥 {s.streak}<span className="sp-label"> Today</span>
    </Link>
  );
}
