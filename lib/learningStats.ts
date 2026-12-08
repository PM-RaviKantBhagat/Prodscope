import { CASES } from "./cases";
import { MOVES } from "./moves";
import type { LearnEvent } from "./store";

type Ev = LearnEvent & { at: string };
const DAY = 86_400_000;
const ist = (iso: string) => new Date(Date.parse(iso) + 5.5 * 3_600_000).toISOString().slice(0, 10);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export type LearningStats = {
  learners: { today: number; week: number; month: number };
  reps: { today: number; week: number; month: number };
  /** North star: coached reps per active learner in the last 7 days. */
  repsPerLearnerWeek: number;
  activation: { newVisitors: number; activated: number; pct: number };
  quality: { avgScore: number; firstTry: number; retry: number; lift: number; passRate: number; improvedPct: number; retried: number };
  learnerRetention: { cohort: number; returned: number; pct: number };
  split: { cases: number; drills: number };
  cases: { slug: string; title: string; icon: string; started: number; finished: number; finishPct: number; avg: number; steps: { name: string; reached: number }[] }[];
  moves: { name: string; icon: string; reps: number; avg: number }[];
  daily: { day: string; learners: number; reps: number }[];
  voice: { week: number; month: number };
  proofs: { month: number };
  repsPerLearner: { label: string; learners: number }[];
};

/** Turns raw learning events into the product-success numbers on the dashboard. */
export function learningStats(events: Ev[], newVisitors: string[]): LearningStats {
  const now = Date.now();
  const todayIst = ist(new Date().toISOString());
  const within = (e: Ev, days: number) => now - Date.parse(e.at) < days * DAY;
  const reps = events.filter((e) => e.name === "rep");
  const r30 = reps.filter((e) => within(e, 30));
  const r7 = reps.filter((e) => within(e, 7));
  const rToday = r30.filter((e) => ist(e.at) === todayIst);
  const uniq = (xs: Ev[]) => new Set(xs.map((e) => e.visitor)).size;

  // Activation: new visitors in the last 30 days who did at least one coached rep.
  const repVisitors = new Set(reps.map((e) => e.visitor));
  const activated = newVisitors.filter((v) => repVisitors.has(v)).length;

  // Quality: first try vs retry, and whether people improve on the same step.
  const first = r30.filter((e) => e.attempt <= 1).map((e) => e.score);
  const retry = r30.filter((e) => e.attempt > 1).map((e) => e.score);
  const byStep = new Map<string, Ev[]>();
  for (const e of r30) (byStep.get(`${e.visitor}|${e.item}`) ?? byStep.set(`${e.visitor}|${e.item}`, []).get(`${e.visitor}|${e.item}`)!).push(e);
  const retriedSteps = [...byStep.values()].filter((l) => l.length > 1);
  const improved = retriedSteps.filter((l) => l[l.length - 1].score > l[0].score).length;

  // Learner retention: of people whose first rep was 8-37 days ago, how many did another rep on days 1-7 after.
  const dayN = (iso: string) => Math.floor(Date.parse(`${ist(iso)}T00:00:00Z`) / DAY);
  const perLearner = new Map<string, number[]>();
  for (const e of reps) (perLearner.get(e.visitor) ?? perLearner.set(e.visitor, []).get(e.visitor)!).push(dayN(e.at));
  const today = dayN(new Date().toISOString());
  let cohort = 0;
  let returned = 0;
  for (const ds of perLearner.values()) {
    const d0 = Math.min(...ds);
    if (today - d0 >= 8 && today - d0 <= 37) {
      cohort++;
      if (ds.some((d) => d - d0 >= 1 && d - d0 <= 7)) returned++;
    }
  }

  // Cases: how far people get through each case.
  const cases = CASES.map((c) => {
    const ev = r30.filter((e) => e.item.startsWith(`case:${c.slug}:`));
    const reached = c.steps.map((st) => new Set(ev.filter((e) => e.item === `case:${c.slug}:${st.id}`).map((e) => e.visitor)).size);
    const started = new Set(ev.map((e) => e.visitor)).size;
    const finished = reached[reached.length - 1] ?? 0;
    return {
      slug: c.slug,
      title: c.title,
      icon: c.icon,
      started,
      finished,
      finishPct: pct(finished, started),
      avg: r1(avg(ev.map((e) => e.score))),
      steps: c.steps.map((st, i) => ({ name: MOVES.find((m) => m.id === st.move)?.name ?? st.id, reached: reached[i] })),
    };
  }).sort((a, b) => b.started - a.started);

  const moves = MOVES.map((m) => {
    const ev = r30.filter((e) => e.move === m.id);
    return { name: m.name, icon: m.icon, reps: ev.length, avg: r1(avg(ev.map((e) => e.score))) };
  }).sort((a, b) => b.reps - a.reps);

  const days = new Map<string, { s: Set<string>; n: number }>();
  for (const e of r30) {
    const d = ist(e.at);
    const x = days.get(d) ?? { s: new Set<string>(), n: 0 };
    x.s.add(e.visitor);
    x.n++;
    days.set(d, x);
  }

  const perUser = new Map<string, number>();
  for (const e of r30) perUser.set(e.visitor, (perUser.get(e.visitor) ?? 0) + 1);
  const bucket = (lo: number, hi: number) => [...perUser.values()].filter((n) => n >= lo && n <= hi).length;

  const voice = events.filter((e) => e.name === "voice");
  return {
    learners: { today: uniq(rToday), week: uniq(r7), month: uniq(r30) },
    reps: { today: rToday.length, week: r7.length, month: r30.length },
    repsPerLearnerWeek: r1(uniq(r7) ? r7.length / uniq(r7) : 0),
    activation: { newVisitors: newVisitors.length, activated, pct: pct(activated, newVisitors.length) },
    quality: {
      avgScore: r1(avg(r30.map((e) => e.score))),
      firstTry: r1(avg(first)),
      retry: r1(avg(retry)),
      lift: r1(retry.length && first.length ? avg(retry) - avg(first) : 0),
      passRate: pct(r30.filter((e) => e.score >= 4).length, r30.length),
      improvedPct: pct(improved, retriedSteps.length),
      retried: retriedSteps.length,
    },
    learnerRetention: { cohort, returned, pct: pct(returned, cohort) },
    split: { cases: r30.filter((e) => e.item.startsWith("case:")).length, drills: r30.filter((e) => e.item.startsWith("drill:")).length },
    cases,
    moves,
    daily: [...days].map(([day, x]) => ({ day, learners: x.s.size, reps: x.n })).sort((a, b) => a.day.localeCompare(b.day)),
    voice: { week: voice.filter((e) => within(e, 7)).length, month: voice.filter((e) => within(e, 30)).length },
    proofs: { month: events.filter((e) => e.name === "proof" && within(e, 30)).length },
    repsPerLearner: [
      { label: "1 rep", learners: bucket(1, 1) },
      { label: "2–5 reps", learners: bucket(2, 5) },
      { label: "6–20 reps", learners: bucket(6, 20) },
      { label: "21+ reps", learners: bucket(21, Infinity) },
    ],
  };
}
