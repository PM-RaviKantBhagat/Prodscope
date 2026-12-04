"use client";

import Link from "next/link";
import { useLearn } from "./useLearn";

/** Header shortcut to today's step on the path, with the day streak and a dot until today's step is done. */
export default function StreakPill() {
  const s = useLearn();
  if (!s.ready) return <Link href="/path" className="streak-pill">🔥 Today</Link>;
  const todo = !s.todayTasks.includes("path");
  return (
    <Link href="/path" className={`streak-pill ${todo ? "todo" : ""}`} title={todo ? "Today's step is waiting" : "Today's step is done"}>
      🔥 {s.streak}<span className="sp-label"> Today</span>
    </Link>
  );
}
