import type { KpiTree } from "./kpi/trees";

/** One step of a metric-drop investigation: a question, choices, and (optionally) data to look at first. */
export type RcaOption = { text: string; ok: boolean; why: string };
export type RcaRow = { name: string; change: number; worse: boolean; highlight?: boolean };
export type RcaStep = {
  key: string;
  stage: string;
  data?: { title: string; note?: string; rows?: RcaRow[]; facts?: string[] };
  ask: string;
  options: RcaOption[];
  lesson: string;
};
export type RcaCase = { slug: string; company: string; metric: string; drop: number; kind: "internal" | "external"; steps: RcaStep[]; culprit: { driver: string; leaf: string }; story: string };

/** Metrics where a bigger number is bad news (time, cost, complaints...). */
const LOWER_IS_BETTER = /\b(time|delay|wait|complaint|defect|churn|cost|cac|cancel|refund|error|missing|expired|loss|distance|drop[- ]?off|bounce|fraud|failure|abandon)/i;
export const lowerIsBetter = (m: string) => LOWER_IS_BETTER.test(m);

function shuffle<T>(a: T[], r: () => number): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Builds a fresh, believable metric-drop case from a product's KPI tree. */
export function buildCase(t: KpiTree, r: () => number = Math.random): RcaCase {
  const nsm = t.nsm.text;
  const drop = 8 + Math.floor(r() * 13); // 8-20%
  const kind: "internal" | "external" = r() < 0.5 ? "internal" : "external";
  const di = Math.floor(r() * t.drivers.length);
  const driver = t.drivers[di];
  const li = Math.floor(r() * driver.children.length);
  const leaf = driver.children[li];
  const leafBad = lowerIsBetter(leaf.text);
  const where = kind === "internal" ? "in every city, on both Android and iPhone" : "mostly in two big cities, on both Android and iPhone";
  const when = kind === "internal" ? "It started suddenly last Tuesday." : "It has been sliding a little more each day for two weeks.";

  const driverRows: RcaRow[] = t.drivers.map((d, i) => {
    const bad = lowerIsBetter(d.text);
    if (i === di) return { name: d.text, change: round1((bad ? 1 : -1) * (drop * (1.1 + r() * 0.5))), worse: true, highlight: true };
    const c = round1((r() - 0.5) * 2.4);
    return { name: d.text, change: c, worse: bad ? c > 0 : c < 0 };
  });
  const leafRows: RcaRow[] = driver.children.map((c, i) => {
    const bad = lowerIsBetter(c.text);
    if (i === li) return { name: c.text, change: round1((bad ? 1 : -1) * (drop * (1.6 + r() * 1.2))), worse: true, highlight: true };
    const ch = round1((r() - 0.5) * 3);
    return { name: c.text, change: ch, worse: bad ? ch > 0 : ch < 0 };
  });

  const moved = `${leafBad ? "rose" : "fell"} sharply`;
  const internalStory = `Last Tuesday's app update changed something that made "${leaf.text}" get worse, which pulled down "${driver.text}" and with it "${nsm}".`;
  const externalStory = `Something outside ${t.company}, like a rival's big offer or a local event in those two cities, hit "${leaf.text}", which pulled down "${driver.text}" and "${nsm}".`;

  const steps: RcaStep[] = [
    {
      key: "first",
      stage: "1 · Before anything else",
      data: { title: "The alert", facts: [`${t.company}'s ${nsm} is down ${drop}% this week compared with last week.`, "Your manager asks: what happened?"] },
      ask: "What's your first move?",
      options: shuffle(
        [
          { text: "Check the number is real: is tracking or the dashboard broken, and is the comparison fair?", ok: true, why: "Always rule out a data problem first. A broken event or a holiday week in the comparison can fake a drop, and you'd waste days chasing nothing." },
          { text: "Launch a discount to win users back", ok: false, why: "That's jumping to a solution before knowing the problem. If the cause is a bug, a discount burns money and fixes nothing." },
          { text: "Ask engineering to undo the last release", ok: false, why: "Maybe later, but you don't know yet that the release caused it. Rolling back blindly can break other things." },
          { text: "Tell the team a competitor must have stolen users", ok: false, why: "That's a guess, not a finding. Good RCA follows evidence, not hunches." },
        ],
        r,
      ),
      lesson: "Step 1: first make sure the drop is real. Check tracking, the dashboard and the comparison period.",
    },
    {
      key: "scope",
      stage: "2 · When and where",
      data: { title: "What you found", facts: ["Tracking is fine and the comparison is fair. The drop is real.", when, `It shows up ${where}.`] },
      ask: "What does this pattern point to?",
      options: shuffle(
        kind === "internal"
          ? [
              { text: "Something we changed (an app update, a price change, a new rule)", ok: true, why: "A sudden drop everywhere at once usually means a change on our side. Outside events rarely hit every city on the same day." },
              { text: "A slow change in what users like", ok: false, why: "Tastes change slowly. This drop was sudden and everywhere." },
              { text: "A competitor in one city", ok: false, why: "That would show up in one place, not in every city at once." },
            ]
          : [
              { text: "Something outside us, in those cities (a rival's offer, weather, a local event)", ok: true, why: "A gradual drop in only some cities points outside. Our own changes usually hit everywhere at once." },
              { text: "Our app update last Tuesday", ok: false, why: "An app update would hit every city, and would start on one day. This is only two cities and gradual." },
              { text: "A tracking bug", ok: false, why: "You already ruled that out in step 1." },
            ],
        r,
      ),
      lesson: "Step 2: ask when it started (sudden or gradual) and where (everywhere or some places). That splits 'our change' from 'something outside'.",
    },
    {
      key: "branch",
      stage: "3 · Split it with the KPI tree",
      data: { title: `What makes "${nsm}"`, note: "Change this week vs last week", rows: driverRows.map((x) => ({ ...x, highlight: false })) },
      ask: "Which branch explains the drop?",
      options: shuffle(
        t.drivers.map((d, i) => ({
          text: d.text,
          ok: i === di,
          why: i === di ? `Right. "${d.text}" moved far more than anything else, so the problem lives in this branch.` : `"${d.text}" barely moved. Look for the branch with the biggest change in the wrong direction.`,
        })),
        r,
      ),
      lesson: "Step 3: don't guess causes. Break the big number into its parts and find the part that actually moved.",
    },
    {
      key: "leaf",
      stage: "4 · Go one level deeper",
      data: { title: `What moves "${driver.text}"`, note: "Change this week vs last week", rows: leafRows.map((x) => ({ ...x, highlight: false })) },
      ask: "Which number is behind it?",
      options: shuffle(
        driver.children.map((c, i) => ({
          text: c.text,
          ok: i === li,
          why: i === li ? `Yes. "${c.text}" ${moved}. ${c.why}` : `"${c.text}" is roughly flat. Find the one with the big change.`,
        })),
        r,
      ),
      lesson: "Step 4: keep splitting until you reach a number one team can act on.",
    },
    {
      key: "story",
      stage: "5 · Form a hypothesis",
      data: { title: "Everything you know", facts: [`The drop is real, ${kind === "internal" ? "sudden and everywhere" : "gradual and in two cities"}.`, `"${driver.text}" fell, because "${leaf.text}" ${moved}.`] },
      ask: "What's the most likely story?",
      options: shuffle(
        [
          { text: kind === "internal" ? internalStory : externalStory, ok: true, why: "This story fits every fact: the timing, the place and the exact number that moved." },
          { text: kind === "internal" ? externalStory : internalStory, ok: false, why: kind === "internal" ? "An outside event wouldn't hit every city on the same day." : "An app update would hit every city at once, not two cities slowly." },
          { text: `Users are simply getting bored of ${t.company}`, ok: false, why: "Boredom is slow and would show up across many numbers, not one sharp move." },
          { text: "It's just a normal seasonal dip", ok: false, why: "Seasonal dips show up every year at the same time and across the board. This one is concentrated in one number." },
        ],
        r,
      ),
      lesson: "Step 5: a good hypothesis explains all the facts, not just some of them.",
    },
    {
      key: "fix",
      stage: "6 · Fix it and prevent it",
      ask: "What do you do now?",
      options: shuffle(
        [
          {
            text:
              kind === "internal"
                ? `Confirm it (compare users on the old vs new app), then fix or undo the change, and add an alert on "${leaf.text}"`
                : `Confirm it (check what the rival launched in those cities), respond where it matters, and add an alert on "${leaf.text}" by city`,
            ok: true,
            why: "Test the hypothesis before acting, fix the real cause, and set up an early warning so it's caught in hours next time, not a week.",
          },
          { text: "Give every user a 50% discount this week", ok: false, why: "Expensive, and it doesn't touch the real cause. The number will fall again when the discount ends." },
          { text: "Wait a few weeks to see if it recovers", ok: false, why: "Every week of waiting costs orders and trust. You already have a strong hypothesis to test." },
          { text: "Start a full redesign of the app", ok: false, why: "Far too big for a problem you've traced to one number." },
        ],
        r,
      ),
      lesson: "Step 6: validate, fix the root cause, then prevent repeats with a monitor or alert.",
    },
  ];
  return { slug: t.slug, company: t.company, metric: nsm, drop, kind, steps, culprit: { driver: driver.text, leaf: leaf.text }, story: kind === "internal" ? internalStory : externalStory };
}
