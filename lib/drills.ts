import type { MoveId } from "./moves";

/**
 * Endless drills: one thinking move, applied to any of the 200 products in the library.
 * Each move has a few question shapes so reps don't feel repetitive.
 */
const TEMPLATES: Record<MoveId, string[]> = {
  clarify: [
    "The CEO of {c} says: \"Grow {c} this year.\" Before solving anything, what 3 or 4 questions do you ask, and why does each matter?",
    "An interviewer says: \"Improve {c}.\" What do you clarify first, and what assumptions do you state before moving on?",
    "Your manager at {c} says: \"Engagement is down, fix it.\" What do you need to pin down before you start?",
  ],
  user: [
    "Pick one specific user group for {c}. Say why you chose them, and write their job: When I… but… help me… so I…",
    "Who is {c}'s most valuable user segment, and who is the most underserved one? Pick one to focus on and explain the pain they have today.",
    "Describe a first-time user of {c}: their situation, what they're trying to get done, and what could make them give up.",
  ],
  metric: [
    "Choose a north star metric for {c}. Say why it reflects user value and leads to revenue, and name two guardrails.",
    "{c} wants to know if its product is getting better for users. What one metric would you track weekly, and what would you watch so it isn't gamed?",
    "Name one lagging business metric and two leading user-behaviour metrics for {c}, and explain how they connect.",
  ],
  equation: [
    "Write {c}'s revenue as an equation of user behaviours, at least two levels deep.",
    "Break {c}'s most important usage number (orders, bookings, sessions, whatever fits) into a KPI tree two levels deep, with no overlaps.",
    "Write {c}'s monthly active users as new + returning + reactivated, and break one of them down one more level.",
  ],
  data: [
    "{c}'s key weekly metric fell 10%. Before guessing causes, what do you check about the data itself, and which 4 splits do you look at first?",
    "You have one dashboard for {c}: the funnel from first open to first payment. Which steps would you expect to leak most, and how would you confirm where the real drop is?",
    "{c}'s retention looks flat overall, but leadership is worried. How would you use cohorts and segments to find what's really happening?",
  ],
  rootcause: [
    "Complaints about {c} rose sharply this month. Use the iceberg: what events, patterns and structures could be behind it? How would you confirm one?",
    "{c}'s new users are leaving faster than last quarter. List likely causes, split into internal and external, and say how you'd test the top one.",
    "{c} keeps getting the same type of support ticket. Ask 'why' a few times and find the structure you'd fix.",
  ],
  outcomes: [
    "{c} wants 20% more revenue next year. Name 3 product outcomes (changes in user behaviour, not features) linked to its revenue equation.",
    "Rewrite this as a product outcome for {c}: \"Launch a referral program.\" Then name how you'd measure it.",
    "{c}'s business goal is lower cost per order. What user behaviours would need to change to get there?",
  ],
  estimate: [
    "Estimate {c}'s number of daily active users in India. Formula first, then assumptions with reasons, then a sanity check.",
    "Estimate how much revenue {c} makes in a month in India. Show the formula and each assumption.",
    "Estimate how many support agents {c} needs. Formula first, then the numbers, then a sanity check.",
  ],
  prioritise: [
    "Give 3 different ideas to improve {c} for one user group. Pick one using clear criteria, say what you give up, and how you'll measure success.",
    "{c} can build only one thing this quarter: a feature for new users or one for loyal users. How do you decide? Pick one and defend it.",
    "Write a testable hypothesis for one improvement to {c}: the change, which users, which metric, how much, by when. Add a guardrail.",
  ],
};

export function drillPrompt(move: MoveId, company: string, seed: number) {
  const list = TEMPLATES[move];
  return list[Math.abs(seed) % list.length].replaceAll("{c}", company);
}
