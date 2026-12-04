/**
 * The nine thinking moves. Every PM case is some mix of these; a case goes wrong at the move that breaks.
 * Cases, drills, basics and mastery all use these ids.
 */
export type MoveId = "clarify" | "user" | "metric" | "equation" | "data" | "rootcause" | "outcomes" | "estimate" | "prioritise";

export type Move = {
  id: MoveId;
  icon: string;
  name: string;
  /** One line: what doing this move well looks like. */
  short: string;
  /** What the coach checks in any answer for this move. */
  look: string[];
  /** Basics that unlock this move. */
  basics: string[];
};

export const MOVES: Move[] = [
  {
    id: "clarify",
    icon: "❓",
    name: "Clarify the goal",
    short: "Ask what success means, for whom, by when and within what limits, before solving anything.",
    look: ["Asks what the goal or metric really is", "Asks about scope: which users, which market, which time frame", "Asks about constraints (budget, time, what must not get worse)", "Says why each question matters, briefly"],
    basics: ["clarifying-questions"],
  },
  {
    id: "user",
    icon: "🧍",
    name: "Pick the user and their job",
    short: "Choose one specific user group and say what progress they are trying to make, and what blocks them.",
    look: ["Picks one specific user segment and says why that one", "States the job: the progress the user wants, not a feature", "Names the barrier or pain in the user's real situation"],
    basics: ["jtbd", "segmentation"],
  },
  {
    id: "metric",
    icon: "🎯",
    name: "Choose the metric",
    short: "One metric that reflects user value and leads to revenue, plus a guardrail that must not get worse.",
    look: ["Names one specific primary metric, with a time window", "Explains why it reflects user value and the business goal", "Names at least one guardrail or counter-metric"],
    basics: ["north-star", "lagging-leading"],
  },
  {
    id: "equation",
    icon: "🧮",
    name: "Write the equation",
    short: "Break the goal into a multiplication or sum of user behaviours, two levels deep, with no overlaps.",
    look: ["Starts from the goal metric", "Breaks it into factors that multiply or add up, with no overlap", "Goes at least two levels deep", "The lowest level is things users do (behaviours), not features"],
    basics: ["revenue-equations", "kpi-tree", "mece"],
  },
  {
    id: "data",
    icon: "🔎",
    name: "Check and split the data",
    short: "Read the numbers you have, find the biggest gap, and split by segment before believing any story.",
    look: ["Uses the actual numbers given, not generic statements", "Splits by segment (platform, city, new vs old, time, step)", "Finds where the change or gap is biggest", "Flags numbers that look wrong or contradict each other"],
    basics: ["segmentation", "funnels", "cohorts"],
  },
  {
    id: "rootcause",
    icon: "🧊",
    name: "Find the root cause",
    short: "Treat the visible problem as a symptom. Go from event to pattern to the structure causing it.",
    look: ["Separates the symptom from the cause", "Considers internal vs external causes", "Points to a structure (a process, policy, design or incentive) not just an event", "Says how to confirm the cause with data"],
    basics: ["iceberg", "five-whys"],
  },
  {
    id: "outcomes",
    icon: "🔁",
    name: "State product outcomes",
    short: "Turn the business goal into changes in user behaviour your team can move. Not features.",
    look: ["Each outcome is a change in what users do, with a direction", "Each outcome links to a branch of the equation", "No features or solutions dressed up as outcomes"],
    basics: ["outcomes-vs-outputs", "lagging-leading"],
  },
  {
    id: "estimate",
    icon: "📐",
    name: "Estimate a number",
    short: "Formula first, then each assumption with a reason, then the maths, then a sanity check.",
    look: ["Writes the formula before any numbers", "States each assumption with a short reason", "Does the maths correctly", "Sanity-checks the result against something known"],
    basics: ["guesstimates"],
  },
  {
    id: "prioritise",
    icon: "⚖️",
    name: "Prioritise with trade-offs",
    short: "Several options, explicit criteria, one choice, what you give up, and how you'll know it worked.",
    look: ["Offers more than one option", "Uses explicit criteria (impact, effort, confidence, risk)", "Picks one and says what is traded off", "Names how success is measured, plus a guardrail"],
    basics: ["prioritisation", "hypothesis"],
  },
];

export const moveById = (id: string) => MOVES.find((m) => m.id === id);

/** Mastery levels per move, from the learner's reps. */
export const LEVELS = [
  { n: 0, name: "New", need: "Do your first rep" },
  { n: 1, name: "Learning", need: "2 good reps" },
  { n: 2, name: "Solid", need: "5 good reps, average 3.5+" },
  { n: 3, name: "Sharp", need: "10 good reps, average 4+" },
] as const;

export type Rep = { id: string; move: MoveId; score: number; at: string; src: string };

export function masteryOf(reps: Rep[], move: MoveId) {
  const mine = reps.filter((r) => r.move === move);
  const good = mine.filter((r) => r.score >= 4).length;
  const recent = mine.slice(-8);
  const avg = recent.length ? recent.reduce((n, r) => n + r.score, 0) / recent.length : 0;
  const level = good >= 10 && avg >= 4 ? 3 : good >= 5 && avg >= 3.5 ? 2 : good >= 2 ? 1 : 0;
  const nextGood = [2, 5, 10, 10][level];
  return { reps: mine.length, good, avg: Math.round(avg * 10) / 10, level, progress: level === 3 ? 1 : Math.min(1, good / nextGood) };
}

/** The move to practise next: lowest level, then lowest recent average, then fewest reps. */
export function weakestMove(reps: Rep[]): MoveId {
  return [...MOVES].map((m) => ({ id: m.id, ...masteryOf(reps, m.id) })).sort((a, b) => a.level - b.level || a.avg - b.avg || a.reps - b.reps)[0].id;
}
