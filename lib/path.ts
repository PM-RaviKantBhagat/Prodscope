/**
 * The 30-day "Think like a PM" path. Built from research on career switchers and what Indian PM interviews test:
 * weeks 1-2 build thinking (users, problems, money, metrics), weeks 3-4 apply it to interview rounds.
 * `auto` lists progress keys that complete the day by themselves; otherwise the learner ticks it off.
 */
export type PathDay = {
  day: number;
  week: number;
  title: string;
  why: string;
  task: string;
  links: { href: string; label: string }[];
  /** Prefixes of progress keys (e.g. "kpi:", "mock:rca") that mark the day done. */
  auto?: string[];
  minutes: number;
};

export const WEEKS = [
  { n: 1, title: "See products like a PM", goal: "Users, problems and money, from first principles" },
  { n: 2, title: "Metrics and systems", goal: "North stars, KPI trees, funnels and side effects" },
  { n: 3, title: "Analytical rounds", goal: "Metric drops, guesstimates and metrics questions" },
  { n: 4, title: "Product sense, strategy and your story", goal: "Design questions, strategy, behavioural and full mocks" },
];

export const PATH: PathDay[] = [
  { day: 1, week: 1, minutes: 15, title: "What a PM really does, and why your background counts", why: "PMs decide what to build and why, for users and for the business. Hotels, sales, ops and support all teach the core: understanding people and fixing what's broken.", task: "Do one skill lesson. Then write 3 things your past job taught you about customers.", links: [{ href: "/learn", label: "Skill lessons" }], auto: ["lesson:"] },
  { day: 2, week: 1, minutes: 20, title: "User, problem, goal", why: "The most common interview mistake is jumping to solutions. Every answer starts with who the user is, what hurts, and what goal matters.", task: "Read the Zepto teardown. Then write your own short teardown and get AI feedback.", links: [{ href: "/t/zepto", label: "Zepto teardown" }, { href: "/practice", label: "Write your teardown" }] },
  { day: 3, week: 1, minutes: 15, title: "Actors and actions", why: "First-principles thinking starts by mapping who is in the system and what each one does. For food delivery: customer, restaurant, rider, platform.", task: "Pick Swiggy. List every actor and the 3 key actions each one takes. Which actor is the platform failing most?", links: [{ href: "/t/swiggy-instamart", label: "Swiggy teardown" }] },
  { day: 4, week: 1, minutes: 15, title: "How products make money", why: "Commissions, subscriptions, ads and margins each push a product in a different direction. The business model explains many product choices.", task: "Compare two products side by side and write which business model is stronger and why.", links: [{ href: "/compare?a=zepto&b=blinkit", label: "Compare Zepto and Blinkit" }] },
  { day: 5, week: 1, minutes: 10, title: "Ask 'why' until you hit something true", why: "A feature request is a guess at a solution. Asking why, again and again, gets you to the real need.", task: "Take 'users want a dark mode' and ask why 5 times. Write where you end up.", links: [{ href: "/today", label: "Today's workout" }] },
  { day: 6, week: 1, minutes: 15, title: "Decisions and trade-offs", why: "PMs rarely choose between good and bad. It's usually users vs business, or speed vs quality.", task: "Play one product as its PM and win.", links: [{ href: "/play/random", label: "Play a product" }], auto: ["game:"] },
  { day: 7, week: 1, minutes: 15, title: "Review, and your first proof of work", why: "Recall beats re-reading. And hiring managers trust work they can see.", task: "Clear your reviews in today's workout. Then post a 100-word mini teardown of any app on LinkedIn.", links: [{ href: "/today", label: "Today's workout" }] },

  { day: 8, week: 2, minutes: 15, title: "The north star", why: "One number that grows only when users get real value. Revenue follows it; it doesn't replace it.", task: "Build any product's KPI tree and get the north star right first time.", links: [{ href: "/kpi", label: "KPI tree game" }], auto: ["kpi:"] },
  { day: 9, week: 2, minutes: 20, title: "KPI trees: a consumer app", why: "Every big number is made of smaller numbers. Knowing the tree is how you find problems and ideas.", task: "Build Swiggy's KPI tree. Read 'Your tree, explained simply' at the end.", links: [{ href: "/kpi/swiggy-instamart", label: "Swiggy KPI tree" }], auto: ["kpi:swiggy"] },
  { day: 10, week: 2, minutes: 20, title: "KPI trees: a business product", why: "B2B products have different drivers: businesses, usage per business, and money per business.", task: "Build Razorpay's KPI tree.", links: [{ href: "/kpi/razorpay", label: "Razorpay KPI tree" }], auto: ["kpi:razorpay"] },
  { day: 11, week: 2, minutes: 15, title: "Funnels and retention", why: "Sign-ups show curiosity; coming back shows value. Find the leakiest step before you fix anything.", task: "Do a skill lesson on users or metrics. Then name the leakiest step in one app you use, and one fix.", links: [{ href: "/learn", label: "Skill lessons" }] },
  { day: 12, week: 2, minutes: 10, title: "Second-order effects", why: "Every change ripples. Helping one side of a marketplace can hurt another.", task: "Swiggy adds a ₹10 platform fee. Write what happens next, then what happens after that, for users, restaurants and riders.", links: [{ href: "/t/swiggy-instamart", label: "Swiggy teardown" }] },
  { day: 13, week: 2, minutes: 15, title: "Guardrails and experiments", why: "When you push one number, something else can break. Guardrails catch that. A/B tests tell you what really worked.", task: "Build one more KPI tree and note its guardrail metrics.", links: [{ href: "/kpi/random", label: "Random KPI tree" }], auto: ["kpi:"] },
  { day: 14, week: 2, minutes: 15, title: "Review, and share a KPI tree", why: "Explaining a tree in your own words is the best test that you understand it.", task: "Clear your reviews, then share one KPI tree you built with a short explanation.", links: [{ href: "/today", label: "Today's workout" }, { href: "/kpi", label: "Your KPI trees" }] },

  { day: 15, week: 3, minutes: 15, title: "Root-cause analysis: the method", why: "'Orders fell 15%, why?' is one of the most common rounds. Interviewers grade the steps, not the final guess.", task: "Solve one metric-drop case.", links: [{ href: "/rca", label: "Metric-drop game" }], auto: ["rca:"] },
  { day: 16, week: 3, minutes: 20, title: "Root-cause analysis with an interviewer", why: "In a real round you must ask for the data. Practising out loud builds the habit.", task: "Do a metric-drop mock interview and read your score.", links: [{ href: "/interview?mode=rca", label: "RCA mock interview" }], auto: ["mock:rca"] },
  { day: 17, week: 3, minutes: 10, title: "Guesstimates: the method", why: "Write the formula before any number: people × share who use it × how often. State assumptions aloud, then sanity-check.", task: "Estimate how many cups of coffee Bengaluru drinks a day. Write the formula first.", links: [{ href: "/today", label: "Today's workout" }] },
  { day: 18, week: 3, minutes: 20, title: "Guesstimate practice", why: "Structure matters more than the final number.", task: "Do a guesstimate mock interview.", links: [{ href: "/interview?mode=guesstimate", label: "Guesstimate mock" }], auto: ["mock:guesstimate"] },
  { day: 19, week: 3, minutes: 20, title: "Metrics questions", why: "'How would you measure success of X?' tests whether you pick value metrics over vanity ones.", task: "Do a metrics mock interview.", links: [{ href: "/interview?mode=metrics", label: "Metrics mock" }], auto: ["mock:metrics"] },
  { day: 20, week: 3, minutes: 20, title: "Mixed drill", why: "Switching between round types under time is what real interview days feel like.", task: "Solve one metric drop, then build one KPI tree, back to back.", links: [{ href: "/rca/random", label: "Random case" }, { href: "/kpi/random", label: "Random KPI tree" }], auto: ["rca:"] },
  { day: 21, week: 3, minutes: 15, title: "Review, and write up a case", why: "A short write-up of how you solved a case is strong proof of work.", task: "Clear your reviews, then write 150 words on a metric-drop case you solved: steps, cause and fix.", links: [{ href: "/today", label: "Today's workout" }] },

  { day: 22, week: 4, minutes: 15, title: "Product design: the method", why: "Clarify, pick a user, list their pains, choose one, brainstorm, prioritise, define success, name the trade-off.", task: "Write a teardown with an improvement idea, and get AI feedback.", links: [{ href: "/practice", label: "Practise a teardown" }] },
  { day: 23, week: 4, minutes: 20, title: "Product design practice", why: "The interviewer will push back if you jump to features. Practise holding the structure.", task: "Do a product design mock interview.", links: [{ href: "/interview?mode=design", label: "Design mock" }], auto: ["mock:design"] },
  { day: 24, week: 4, minutes: 20, title: "Strategy and business cases", why: "Should we enter a market, change pricing, or build vs partner? Think in money, users and risk.", task: "Run a startup from idea to profit.", links: [{ href: "/build", label: "Build a startup" }], auto: ["game:build:"] },
  { day: 25, week: 4, minutes: 20, title: "AI product sense", why: "AI rounds are new in 2026: design an AI feature, name its risks, and say how you'd judge its quality.", task: "Do a design mock interview on an AI feature.", links: [{ href: "/interview?mode=design&q=Design%20an%20AI%20feature%20for%20a%20product%20you%20use%20daily.%20How%20would%20you%20measure%20if%20it%20works%3F", label: "AI feature mock" }], auto: ["mock:design"] },
  { day: 26, week: 4, minutes: 20, title: "Your PM story", why: "'Tell me about yourself' and 'Why PM?' need a real story, told in PM language, with numbers.", task: "Do the 'Your PM story' mock and save the rewritten pitch.", links: [{ href: "/interview?mode=story", label: "Your PM story" }], auto: ["mock:story"] },
  { day: 27, week: 4, minutes: 25, title: "Full mock interview 1", why: "Stamina and structure under time.", task: "Do any full mock interview to the end (4+ answers).", links: [{ href: "/interview", label: "Mock interview" }], auto: ["mock:"] },
  { day: 28, week: 4, minutes: 20, title: "Fix your weakest skill", why: "Practice where you're weakest gives the biggest gain.", task: "Check your readiness below and do one exercise for your lowest skill.", links: [{ href: "/path#readiness", label: "Your readiness" }] },
  { day: 29, week: 4, minutes: 25, title: "Full mock interview 2", why: "Compare with mock 1. Better structure is the goal, not a perfect answer.", task: "Do a mock in a different round type from mock 1.", links: [{ href: "/interview", label: "Mock interview" }], auto: ["mock:"] },
  { day: 30, week: 4, minutes: 15, title: "Graduation", why: "Look back at how your thinking changed, and plan the next 30 days.", task: "Review your readiness, write down your 3 biggest lessons, and share your progress.", links: [{ href: "/path#readiness", label: "Your readiness" }] },
];
