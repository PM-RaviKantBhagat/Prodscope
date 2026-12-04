"use client";

import { useCallback, useEffect, useState } from "react";
import type { MoveId, Rep } from "@/lib/moves";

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
  /** Local date the 30-day path was started, or "" if not started. */
  pathStart: string;
  /** Career background, for bridges and coaching (curriculum Background id). */
  background: string;
  /** Day-0 and day-30 assessments. */
  assess: Record<string, AssessRecord>;
  /** The coach's notes on each path day. */
  coach: Record<string, CoachRecord>;
  /** Case Coach progress, by case slug. */
  cases: Record<string, CaseRecord>;
  /** Every coached rep (case steps and drills), for mastery of each thinking move. */
  reps: Rep[];
};

export type StepRecord = { answer: string; score: number; tries: number; good?: string; missing?: string; nudge?: string; basic?: string; passed?: boolean };
export type CaseRecord = { at: string; steps: Record<string, StepRecord>; current: number; done?: boolean; best?: number };

export type AssessRecord = { at: string; skills: { skill: string; score: number; evidence: string }[]; summary: string; strengths: string[]; focus: string; answers: string[] };
export type CoachRecord = {
  at: string;
  answer: string;
  score: number;
  gapSkill: string;
  gap: string;
  nudge?: string;
  praise?: string;
  moves?: { move: string; met: string; quote: string }[];
  retry?: string;
  fixed?: string;
  lesson?: string;
  model?: string[];
  reflection?: string;
  done?: boolean;
};

export type ReviewItem = { id: string; q: string; a: string; why?: string; from: string; due: string; step: number };
const STEPS = [1, 3, 7];

const KEY = "prodscope.learn";
const EVENT = "prodscope-learn";
const empty: LearnState = { xp: 0, days: {}, games: {}, lessons: {}, done: {}, tasks: {}, review: [], pathStart: "", background: "", assess: {}, coach: {}, cases: {}, reps: [] };
export const DAILY_GOAL = 50;
export const XP_PER_LEVEL = 150;

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function read(): LearnState {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v.xp === "number" ? { ...empty, ...v, done: v.done ?? {}, tasks: v.tasks ?? {}, review: v.review ?? [], pathStart: v.pathStart ?? "", background: v.background ?? "", assess: v.assess ?? {}, coach: v.coach ?? {}, cases: v.cases ?? {}, reps: v.reps ?? [] } : empty;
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

/** Missed days a streak survives. Life happens; one missed day shouldn't wipe out weeks of work. */
export const STREAK_FREEZES = 2;

/**
 * Days in a row with any XP, ending today (or yesterday, so a streak isn't lost before you play today).
 * Up to STREAK_FREEZES single missed days are forgiven along the way.
 */
export function streakOf(s: LearnState): number {
  return streakInfo(s).days;
}

export function streakInfo(s: LearnState): { days: number; freezesUsed: number } {
  const d = new Date();
  if (!s.days[today(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  let used = 0;
  for (;;) {
    if (s.days[today(d)]) {
      n++;
      d.setDate(d.getDate() - 1);
      continue;
    }
    // A single missed day is forgiven if there's activity the day before it and a freeze is left.
    const before = new Date(d);
    before.setDate(before.getDate() - 1);
    if (n > 0 && used < STREAK_FREEZES && s.days[today(before)]) {
      used++;
      d.setDate(d.getDate() - 1);
      continue;
    }
    break;
  }
  return { days: n, freezesUsed: used };
}

/** Every progress key, for checking what the learner has done: "kpi:zepto", "rca:...", "mock:design", "game:zepto", "lesson:...". */
export function progressKeys(s: LearnState): string[] {
  return [
    ...Object.keys(s.done),
    ...Object.entries(s.games).filter(([, v]) => v > 0).map(([k]) => `game:${k}`),
    ...Object.keys(s.lessons).map((k) => `lesson:${k}`),
  ];
}

export function setBackground(background: string) {
  return mutateLearn((cur) => ({ ...cur, background }));
}

export function saveAssessment(kind: "baseline" | "final", a: AssessRecord) {
  return mutateLearn((cur) => ({ ...cur, assess: { ...cur.assess, [kind]: a } }));
}

/** Update the coach's notes for one path day. Marking it done also counts toward today's streak. */
export function saveCoach(day: number, patch: Partial<CoachRecord>) {
  return mutateLearn((cur) => {
    const prev = cur.coach[String(day)] ?? ({ at: new Date().toISOString(), answer: "", score: 0, gapSkill: "", gap: "" } as CoachRecord);
    const next = { ...cur, coach: { ...cur.coach, [String(day)]: { ...prev, ...patch } } };
    if (patch.done) {
      const t = today();
      const list = next.tasks[t] ?? [];
      if (!list.includes("path")) next.tasks = { ...next.tasks, [t]: [...list, "path"] };
      next.done = { ...next.done, [`path:${day}`]: 1 };
      next.xp += 10;
      next.days = { ...next.days, [t]: (next.days[t] ?? 0) + 10 };
    }
    return next;
  });
}

const xpFor = (score: number) => (score >= 4 ? 10 : score === 3 ? 6 : 3);

/** Record one coached rep: counts toward mastery of the move, XP and today's streak. */
export function addRep(move: MoveId, score: number, src: string) {
  return mutateLearn((cur) => {
    const t = today();
    const xp = xpFor(score);
    const rep: Rep = { id: `${src}:${Date.now()}`, move, score, at: new Date().toISOString(), src };
    const list = cur.tasks[t] ?? [];
    return { ...cur, xp: cur.xp + xp, days: { ...cur.days, [t]: (cur.days[t] ?? 0) + xp }, reps: [...cur.reps, rep].slice(-1500), tasks: list.includes("rep") ? cur.tasks : { ...cur.tasks, [t]: [...list, "rep"] } };
  });
}

/** Save the state of one step in a case. */
export function saveCaseStep(slug: string, stepId: string, patch: Partial<StepRecord>, current?: number) {
  return mutateLearn((cur) => {
    const prev = cur.cases[slug] ?? { at: new Date().toISOString(), steps: {}, current: 0 };
    const step = { ...(prev.steps[stepId] ?? { answer: "", score: 0, tries: 0 }), ...patch };
    return { ...cur, cases: { ...cur.cases, [slug]: { ...prev, at: new Date().toISOString(), steps: { ...prev.steps, [stepId]: step }, current: current ?? prev.current } } };
  });
}

export function setCaseCurrent(slug: string, current: number) {
  return mutateLearn((cur) => {
    const prev = cur.cases[slug] ?? { at: new Date().toISOString(), steps: {}, current: 0 };
    return { ...cur, cases: { ...cur.cases, [slug]: { ...prev, current } } };
  });
}

/** Finish a case: bonus XP the first time, and keep the best average score. */
export function finishCase(slug: string, avg: number) {
  return mutateLearn((cur) => {
    const prev = cur.cases[slug];
    if (!prev) return cur;
    const t = today();
    const bonus = prev.done ? 0 : 30;
    return {
      ...cur,
      xp: cur.xp + bonus,
      days: { ...cur.days, [t]: (cur.days[t] ?? 0) + bonus },
      done: { ...cur.done, [`case:${slug}`]: Math.max(cur.done[`case:${slug}`] ?? 0, Math.round(avg)) },
      cases: { ...cur.cases, [slug]: { ...prev, done: true, best: Math.max(prev.best ?? 0, avg) } },
    };
  });
}

/** Start a case again from step one (reps already earned are kept). */
export function resetCase(slug: string) {
  return mutateLearn((cur) => {
    const prev = cur.cases[slug];
    if (!prev) return cur;
    return { ...cur, cases: { ...cur.cases, [slug]: { ...prev, steps: {}, current: 0, done: prev.done } } };
  });
}

/** How often each skill was the biggest gap across the learner's answers, most frequent first. */
export function patternsOf(s: LearnState) {
  const recs = Object.values(s.coach).filter((c) => c.gapSkill);
  const counts = new Map<string, number>();
  for (const c of recs) counts.set(c.gapSkill, (counts.get(c.gapSkill) ?? 0) + 1);
  return { total: recs.length, top: [...counts].sort((a, b) => b[1] - a[1]).map(([skill, n]) => ({ skill, n })) };
}

export function startPath() {
  return mutateLearn((cur) => (cur.pathStart ? cur : { ...cur, pathStart: today() }));
}

export function tickPathDay(day: number, on: boolean) {
  return mutateLearn((cur) => {
    const done = { ...cur.done };
    if (on) done[`path:${day}`] = 1;
    else delete done[`path:${day}`];
    return { ...cur, done };
  });
}

/** 0-100 per interview skill, from what the learner has actually done and how mock interviews were scored. */
export function readinessOf(s: LearnState) {
  const mock = (m: string) => (s.done[`mock:${m}`] ?? 0) / 5;
  const kpiStars = Object.entries(s.done).filter(([k]) => k.startsWith("kpi:")).reduce((n, [, v]) => n + v, 0);
  const rcaCount = Object.keys(s.done).filter((k) => k.startsWith("rca:")).length;
  const wins = Object.entries(s.games).filter(([k, v]) => !k.startsWith("build:") && v > 0).length;
  const built = Object.entries(s.games).filter(([k, v]) => k.startsWith("build:") && v > 0).length;
  const lessons = Object.keys(s.lessons).length;
  const pct = (x: number) => Math.round(Math.min(1, x) * 100);
  const skills = [
    { id: "design", name: "Product sense", value: pct(0.6 * mock("design") + 0.4 * Math.min(1, wins / 5)), how: "Product design mock interviews and Play games", href: "/interview?mode=design" },
    { id: "metrics", name: "Metrics and KPI trees", value: pct(0.5 * Math.min(1, kpiStars / 15) + 0.5 * mock("metrics")), how: "KPI trees (stars) and metrics mocks", href: "/kpi" },
    { id: "rca", name: "Root-cause analysis", value: pct(0.5 * Math.min(1, rcaCount / 3) + 0.5 * mock("rca")), how: "Metric-drop cases and RCA mocks", href: "/rca" },
    { id: "guesstimate", name: "Guesstimates", value: pct(mock("guesstimate")), how: "Guesstimate mock interviews", href: "/interview?mode=guesstimate" },
    { id: "strategy", name: "Business and strategy", value: pct(0.5 * Math.min(1, built) + 0.5 * Math.min(1, lessons / 6)), how: "Build a startup and skill lessons", href: "/build" },
    { id: "story", name: "Your story", value: pct(mock("story")), how: "The 'Your PM story' mock interview", href: "/interview?mode=story" },
  ];
  return { skills, overall: Math.round(skills.reduce((n, x) => n + x.value, 0) / skills.length) };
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
    freezesLeft: STREAK_FREEZES - streakInfo(s).freezesUsed,
    level: 1 + Math.floor(s.xp / XP_PER_LEVEL),
    levelXp: s.xp % XP_PER_LEVEL,
    todayXp: s.days[today()] ?? 0,
    todayTasks: s.tasks[today()] ?? [],
    due: dueReviews(s),
  };
}
