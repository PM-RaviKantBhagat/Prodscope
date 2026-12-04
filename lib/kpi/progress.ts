import { dayHash, dayKey } from "@/lib/daily";
/** Player progress for the KPI tree game, kept in the browser. No login. */
export type TreeScore = { stars: number; xp: number; mistakes: number; plays: number; at: string };
export type KpiProgress = {
  trees: Record<string, TreeScore>;
  xp: number;
  daily: { last: string; streak: number };
  introSeen: boolean;
};

const KEY = "prodscope.kpi.v2";
const EMPTY: KpiProgress = { trees: {}, xp: 0, daily: { last: "", streak: 0 }, introSeen: false };

export const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the player's time zone

export function loadProgress(): KpiProgress {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v) return { ...EMPTY, ...v, daily: { ...EMPTY.daily, ...v.daily } };
    // Carry over trees finished in the first version of the game.
    const old = JSON.parse(localStorage.getItem("prodscope.kpi.v1") || "{}") as Record<string, { mistakes: number; plays: number; at: string }>;
    const trees: Record<string, TreeScore> = {};
    for (const [k, t] of Object.entries(old)) trees[k] = { stars: 1, xp: 0, mistakes: t.mistakes, plays: t.plays, at: t.at };
    return { ...EMPTY, trees };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(p: KpiProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}

/** The same product for everyone on a given day (India time, matching the daily workout). */
export function dailySlug(slugs: string[], day = dayKey()): string {
  return slugs[dayHash(day) % slugs.length];
}

/** Day streak after finishing today's tree. */
export function bumpDaily(d: KpiProgress["daily"]): KpiProgress["daily"] {
  const t = today();
  if (d.last === t) return d;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = y.toLocaleDateString("en-CA");
  return { last: t, streak: d.last === yesterday ? d.streak + 1 : 1 };
}
