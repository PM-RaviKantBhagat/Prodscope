/**
 * The Prodscope path: from PM basics to interview-ready AI PM.
 * 7 stages, 23 segments. Each segment has units; each unit has about 5 five-minute lessons.
 * Unit titles here are the plan; lessons appear on the path as their content is written (lib/path/content).
 */

export type SegmentPlan = { n: number; icon: string; title: string; goal: string; units: string[] };
export type StagePlan = { n: number; title: string; goal: string; segments: SegmentPlan[] };

export const STAGES: StagePlan[] = [
  {
    n: 1,
    title: "Foundations",
    goal: "Define the user, the problem and the goal before any solution",
    segments: [
      { n: 1, icon: "🧭", title: "The PM role", goal: "Know what a PM does and see your past work as PM work", units: ["What a PM actually does", "Working with every team", "Your background is an asset"] },
      { n: 2, icon: "🧱", title: "First-principles thinking", goal: "Break any problem down to its basic truths before proposing anything", units: ["User, problem, goal", "Ask why until it breaks", "Actors, actions, entities", "Thinking tools"] },
      { n: 3, icon: "🧍", title: "User and customer thinking", goal: "Understand users through behaviour and evidence, not guesses", units: ["Segments and personas", "Jobs to be done", "Research and evidence", "From notes to insights"] },
      { n: 4, icon: "✍️", title: "Writing and communication", goal: "Write a one-pager a busy engineer or VP understands in 2 minutes", units: ["Clear writing", "PM documents", "Thinking out loud", "Influence"] },
    ],
  },
  {
    n: 2,
    title: "Systems and business",
    goal: "See a product as a system that makes money, and measure it",
    segments: [
      { n: 5, icon: "🔁", title: "Systems thinking", goal: "See how parts affect each other, including effects nobody intended", units: ["Stocks and flows", "Feedback loops", "Second-order effects", "Bottlenecks and levels"] },
      { n: 6, icon: "💰", title: "Business models and unit economics", goal: "Explain how any product makes money and whether each customer is profitable", units: ["Six revenue models", "Revenue equations", "Unit economics", "Marketplaces and platforms"] },
      { n: 7, icon: "🌳", title: "Metrics and KPI trees", goal: "Turn any goal into a measurable tree and know which branch to pull", units: ["Outputs, outcomes, impact", "North star and metric levels", "KPI trees", "Funnels, cohorts, retention", "Guardrails and counter-metrics"] },
    ],
  },
  {
    n: 3,
    title: "Analytical skills",
    goal: "Turn thinking into the structured answers interviewers score",
    segments: [
      { n: 8, icon: "🧮", title: "Data, analytics and SQL", goal: "Pull numbers with SQL, read a dashboard and pass a basic SQL round", units: ["Product analytics", "SQL basics", "SQL for PM questions", "Cohorts and retention", "Statistics for PMs"] },
      { n: 9, icon: "🚨", title: "Root cause analysis", goal: "Diagnose any metric drop in a calm, ordered way", units: ["The RCA framework", "Slicing the data", "Internal vs external causes", "Full cases"] },
      { n: 10, icon: "📐", title: "Guesstimates", goal: "Size anything by stating assumptions and checking they make sense", units: ["Breaking it down", "Top-down vs bottom-up", "Sanity checks and levers"] },
      { n: 11, icon: "⚖️", title: "Prioritisation and roadmaps", goal: "Make trade-offs with clear reasons, and say no", units: ["Frameworks", "Trade-offs", "Outcome roadmaps", "Stakeholders and saying no"] },
    ],
  },
  {
    n: 4,
    title: "Building products",
    goal: "Build with designers and engineers, test ideas and set strategy",
    segments: [
      { n: 12, icon: "🎨", title: "UI/UX design for PMs", goal: "Spot usability problems and give designers feedback as problems", units: ["Seeing like a designer", "Flows and journeys", "From idea to prototype", "Testing and feedback"] },
      { n: 13, icon: "🧪", title: "A/B testing", goal: "Design a clean test and read results without fooling yourself", units: ["Hypotheses", "Test design", "Reading results", "Traps"] },
      { n: 14, icon: "🛠️", title: "Tech and system design for PMs", goal: "Understand how software is built well enough to earn engineers' trust", units: ["How apps work", "APIs and integrations", "System design basics", "Working with engineers"] },
      { n: 15, icon: "🚚", title: "Execution with engineering and ops", goal: "Take a feature from spec to launch, including city rollouts", units: ["Working in sprints", "Launching", "Working with ops", "Incidents"] },
      { n: 16, icon: "♟️", title: "Strategy and go-to-market", goal: "Decide where to play, how to win and how to launch", units: ["Vision and strategy", "Competition and moats", "Market entry and pricing", "Go-to-market and growth"] },
    ],
  },
  {
    n: 5,
    title: "AI product management",
    goal: "Know when to use AI, how it is built, measured and shipped",
    segments: [
      { n: 17, icon: "📈", title: "Machine learning for PMs", goal: "Explain how ranking, forecasting, pricing and fraud models work and fail", units: ["How ML works", "The main ML problems in Indian apps", "Measuring models", "When ML goes wrong", "Working with data scientists"] },
      { n: 18, icon: "🤖", title: "LLMs and agents for PMs", goal: "Know when to use an LLM or agent, what it costs and how it fails", units: ["How LLMs work", "Building with LLMs", "Agents", "Cost, speed, safety"] },
      { n: 19, icon: "🧠", title: "Building AI products", goal: "Find AI-worthy problems, design for trust, measure quality and ship a prototype", units: ["AI product sense", "AI UX and trust", "Evals and quality", "Prototyping with AI tools", "Responsible AI and launch"] },
    ],
  },
  {
    n: 6,
    title: "Sector packs",
    goal: "Know your target company's business and its AI problems",
    segments: [
      { n: 20, icon: "🏙️", title: "Sector packs", goal: "Quick commerce, food delivery, mobility, fintech, e-commerce, travel, content and B2B SaaS", units: ["Quick commerce", "Food delivery", "Mobility", "Fintech and investing", "E-commerce and social commerce", "Travel and hospitality", "Content, media and edtech", "B2B SaaS"] },
    ],
  },
  {
    n: 7,
    title: "Get hired",
    goal: "Turn the learning into interview calls and offers",
    segments: [
      { n: 21, icon: "🎤", title: "Product sense and AI product sense interviews", goal: "Answer any design or improve question with a clear structure", units: ["Design and improve questions", "AI product sense", "Metrics questions", "Timed practice"] },
      { n: 22, icon: "📂", title: "Your story and proof of work", goal: "Tell an honest story and show work that gets you shortlisted", units: ["Your story as a fresher or switcher", "STAR stories", "Proof of work", "Resume and LinkedIn"] },
      { n: 23, icon: "📨", title: "Applications and interview loops", goal: "Find the roles, get referred and prepare for each company's loop", units: ["Where the jobs are", "Referrals and outreach", "Take-home assignments", "Company interview loops"] },
    ],
  },
];
