"use client";

import { useCallback, useEffect, useState } from "react";

/** Game progress, kept in this browser only (no login). */
export type LearnState = {
  xp: number;
  /** XP earned per day, by local date (YYYY-MM-DD). */
  days: Record<string, number>;
  /** Best result per product game: stars 0-3 (0 = played, not won yet). */
  games: Record<string, number>;
  /** Best result per lesson: stars 1-3. */
  lessons: Record<string, number>;
  /** Best result for other activities, keyed like "kpi:zepto", "rca:zepto", "mock:product-sense". */
  done: Record<string, number>;
  /** Daily workout tasks finished, by local date. */
  tasks: Record<string, string[]>;
  /** Things the player got wrong, brought back after 1, 3 and 7 days. */
  review: ReviewItem[];
};

export type ReviewItem = { id: string; q: string; a: string; why?: string; from: string; due: string; step: number };
const STEPS = [1, 3, 7];

const KEY = "prodscope.learn";
const EVENT = "prodscope-learn";
const empty: LearnState = { xp: 0, days: {}, games: {}, lessons: {}, done: {}, tasks: {}, review: [] };
export const DAILY_GOAL = 50;
export const XP_PER_LEVEL = 150;

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function read(): LearnState {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v.xp === "number" ? { ...empty, ...v, done: v.done ?? {}, tasks: v.tasks ?? {}, review: v.review ?? [] } : empty;
  } catch {
    return empty;
  }
}

const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return today(d);
};

/** Read, change and save the shared progress in one step. Usable outside React components. */
export function mutateLearn(fn: (s: LearnState) => LearnState) {
  const next = fn(read());
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
  return next;
}

/** Add XP for today and keep the best score for an activity. */
export function addXp(xp: number, key?: string, score = 1) {
  return mutateLearn((cur) => {
    const t = today();
    const done = { ...cur.done };
    if (key) done[key] = Math.max(done[key] ?? 0, score);
    return { ...cur, xp: cur.xp + xp, days: { ...cur.days, [t]: (cur.days[t] ?? 0) + xp }, done };
  });
}

/** The daily workout's tasks. Finishing all of them earns a one-off bonus. */
export const WORKOUT_TASKS = ["idea", "kpi", "cards", "question"];
export const WORKOUT_BONUS = 25;

/** Mark a daily-workout task as done today, adding the bonus when the last one is finished. */
export function markTask(task: string) {
  return mutateLearn((cur) => {
    const t = today();
    const list = cur.tasks[t] ?? [];
    if (list.includes(task)) return cur;
    const next = [...list, task];
    let { xp, days } = cur;
    if (WORKOUT_TASKS.every((x) => next.includes(x)) && !next.includes("bonus")) {
      next.push("bonus");
      xp += WORKOUT_BONUS;
      days = { ...days, [t]: (days[t] ?? 0) + WORKOUT_BONUS };
    }
    return { ...cur, xp, days, tasks: { ...cur.tasks, [t]: next } };
  });
}

/** Queue something the player got wrong, to come back tomorrow. */
export function addReview(item: Omit<ReviewItem, "due" | "step">) {
  return mutateLearn((cur) => {
    if (cur.review.some((r) => r.id === item.id)) return { ...cur, review: cur.review.map((r) => (r.id === item.id ? { ...r, due: addDays(1), step: 0 } : r)) };
    return { ...cur, review: [...cur.review, { ...item, due: addDays(1), step: 0 }].slice(-300) };
  });
}

/** Knew it: come back later (3, then 7 days), then retire. Forgot: tomorrow again. */
export function gradeReview(id: string, knew: boolean) {
  return mutateLearn((cur) => ({
    ...cur,
    review: cur.review.flatMap((r) => {
      if (r.id !== id) return [r];
      if (!knew) return [{ ...r, step: 0, due: addDays(1) }];
      const step = r.step + 1;
      return step >= STEPS.length ? [] : [{ ...r, step, due: addDays(STEPS[step]) }];
    }),
  }));
}

export const dueReviews = (s: LearnState) => s.review.filter((r) => r.due <= today());

/** Days in a row with any XP, ending today (or yesterday, so a streak isn't lost before you play today). */
export function streakOf(s: LearnState): number {
  const d = new Date();
  if (!s.days[today(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (s.days[today(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export type Badge = { id: string; icon: string; name: string; how: string; got: boolean };

export function badgesOf(s: LearnState, sections: Record<string, string[]> = {}): Badge[] {
  const product = Object.entries(s.games).filter(([k]) => !k.startsWith("build:")).map(([, v]) => v);
  const built = Object.entries(s.games).filter(([k, v]) => k.startsWith("build:") && v === 3).length;
  const wins = product.filter((v) => v > 0).length;
  const flawless = product.filter((v) => v === 3).length;
  const streak = streakOf(s);
  const best = Math.max(0, ...Object.keys(s.days).map((d) => s.days[d]));
  const fullCat = Object.values(sections).some((slugs) => slugs.length > 0 && slugs.every((x) => (s.games[x] ?? 0) > 0));
  return [
    { id: "first", icon: "🚀", name: "First launch", how: "Win your first product game", got: wins >= 1 },
    { id: "five", icon: "🧭", name: "Explorer", how: "Win 5 product games", got: wins >= 5 },
    { id: "twentyfive", icon: "🗺️", name: "Product mapper", how: "Win 25 product games", got: wins >= 25 },
    { id: "flawless", icon: "💎", name: "Flawless", how: "Win a game without losing a life", got: flawless >= 1 },
    { id: "lessons", icon: "📘", name: "Student", how: "Finish 4 skill lessons", got: Object.keys(s.lessons).length >= 4 },
    { id: "streak3", icon: "🔥", name: "On fire", how: "Play 3 days in a row", got: streak >= 3 },
    { id: "streak7", icon: "⚡", name: "Week warrior", how: "Play 7 days in a row", got: streak >= 7 },
    { id: "goal", icon: "🎯", name: "Overachiever", how: `Earn ${DAILY_GOAL * 3} XP in one day`, got: best >= DAILY_GOAL * 3 },
    { id: "founder", icon: "🏗️", name: "Founder", how: "Win a Build a product story", got: built >= 1 },
    { id: "category", icon: "🏆", name: "Category master", how: "Win every game in one category", got: fullCat },
  ];
}

export function useLearn() {
  const [s, setS] = useState<LearnState>(empty);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setS(read());
    setReady(true);
    const sync = () => setS(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  /** Add XP and record a result. Keeps the best stars. */
  const record = useCallback((xp: number, result?: { game?: string; lesson?: string; stars: number }) => {
    const cur = read();
    const t = today();
    const next: LearnState = { ...cur, xp: cur.xp + xp, days: { ...cur.days, [t]: (cur.days[t] ?? 0) + xp }, games: { ...cur.games }, lessons: { ...cur.lessons }, done: { ...cur.done } };
    if (result?.game) next.games[result.game] = Math.max(next.games[result.game] ?? 0, result.stars);
    if (result?.lesson) next.lessons[result.lesson] = Math.max(next.lessons[result.lesson] ?? 0, result.stars);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    setS(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return {
    ...s,
    ready,
    record,
    streak: streakOf(s),
    level: 1 + Math.floor(s.xp / XP_PER_LEVEL),
    levelXp: s.xp % XP_PER_LEVEL,
    todayXp: s.days[today()] ?? 0,
    todayTasks: s.tasks[today()] ?? [],
    due: dueReviews(s),
  };
}
