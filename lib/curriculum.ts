/**
 * The 30-day Prodscope apprenticeship.
 *
 * Every day: a bridge from the learner's own career, one concept, a question answered out loud first,
 * coach feedback against an answer map, a retry of the biggest gap, and a one-line reflection.
 * Every 7th day is real-world fieldwork. Built from research on non-tech career switchers and what
 * Indian PM interviews test (see research/pm-aspirants-research.md in the Prodscop project).
 */

export type Background = "hospitality" | "sales" | "ops" | "support" | "general";

export const BACKGROUNDS: { id: Background; label: string; icon: string }[] = [
  { id: "hospitality", label: "Hotels and hospitality", icon: "🏨" },
  { id: "sales", label: "Sales, BD or account management", icon: "🤝" },
  { id: "ops", label: "Operations or supply chain", icon: "⚙️" },
  { id: "support", label: "Customer support or success", icon: "🎧" },
  { id: "general", label: "Something else (marketing, analytics, engineering, fresher)", icon: "✨" },
];

/** The six skills every answer is judged on. Same names everywhere: coach, baseline, progress. */
export const SKILLS = ["Clarify the problem", "Structure", "User focus", "Metrics", "Trade-offs", "Communication"] as const;
export type Skill = (typeof SKILLS)[number];

export type Day = {
  day: number;
  week: number;
  minutes: number;
  title: string;
  /** One short idea, in plain words. */
  concept: string;
  /** The same idea in the learner's old world. */
  bridge: Record<Background, string>;
  /** A real product that shows the idea. */
  example: string;
  /** The question the learner answers out loud first. */
  ask: string;
  /** What a strong answer does, and the usual traps. Used by the coach; shown after the answer. */
  moves: string[];
  traps: string[];
  /** A practice tool for the day, with progress keys that count as done. */
  practice?: { href: string; label: string; auto: string[] };
  /** Fieldwork days: a real-world task, reported back by voice. */
  fieldwork?: boolean;
};

export const WEEKS = [
  { n: 1, title: "See like a PM", goal: "Users, problems and money, from first principles" },
  { n: 2, title: "Metrics and systems", goal: "North stars, KPI trees, loops and side effects" },
  { n: 3, title: "Analytical rounds", goal: "Metric drops, guesstimates and prioritisation" },
  { n: 4, title: "Product sense, strategy and your story", goal: "Design, strategy, specs and your 'why PM'" },
];

export const DAYS: Day[] = [
  // ---------------- Week 1: See like a PM ----------------
  {
    day: 1, week: 1, minutes: 15,
    title: "What a PM actually does",
    concept: "A product manager decides what to build and why: which user problem to solve, how we'll know it worked, and what we'll say no to. PMs don't need to code. They need to understand people, numbers and trade-offs, and get a team moving in one direction.",
    bridge: {
      hospitality: "A good front-office or F&B manager already does this: you notice what guests struggle with, decide what to fix first, and check whether satisfaction scores improve.",
      sales: "In sales you hear customer pain every day, know which objections lose deals, and push the company to fix what customers need. That is half of a PM's job.",
      ops: "In ops you find bottlenecks, decide which fix gives the biggest gain, and measure it. PMs do the same, but for a product people use.",
      support: "Support sees every bug and every confused user first. PMs turn those patterns into decisions about what to build.",
      general: "Whatever you've done, you've had to decide what matters most with limited time. That's the core of a PM's job.",
    },
    example: "When Swiggy added Instamart, a PM had to answer: which user problem does this solve, how will we know it's working, and what will we not build to make room for it?",
    ask: "Think of one problem you solved for customers in your past job. Tell me who the customer was, what the problem was, what you did, and how you knew it worked.",
    moves: ["Names a specific customer or user group", "Describes the problem from the customer's side", "Explains the action and why that action", "Says how success was measured, ideally with a number"],
    traps: ["Talks only about effort, not the customer", "No result or number", "Vague words like 'improved things'"],
  },
  {
    day: 2, week: 1, minutes: 15,
    title: "Users and the job they hire a product for",
    concept: "People don't want a product; they want a job done in their life. Someone ordering food at midnight isn't buying a biryani, they're buying 'not going hungry without leaving home'. Start every product question by asking: who exactly is the user, and what job are they hiring this for?",
    bridge: {
      hospitality: "A business traveller and a honeymoon couple can book the same room for completely different jobs: one wants fast Wi-Fi and a quiet desk, the other wants a view and privacy.",
      sales: "Two buyers can sign the same contract for different jobs: one wants to cut costs, the other wants to look good to their boss. You pitch differently to each.",
      ops: "Two warehouses use the same software for different jobs: one needs speed, the other needs zero errors. Same tool, different success.",
      support: "Two customers call about the same feature: one needs it to work today for a deadline, the other is just curious. Their job decides what 'help' means.",
      general: "Think of two friends who use the same app for different reasons. That difference is the job to be done.",
    },
    example: "Zepto's users include a student who forgot maggi at 11pm and a parent who needs milk before school. Same app, different jobs, different features matter.",
    ask: "Pick an app you use every week. Who are two different kinds of users of that app, and what job is each one hiring it for?",
    moves: ["Names two clearly different user groups", "States each group's job in their words, not the app's features", "Says what matters most to each group", "Connects the job to a product choice"],
    traps: ["Describes features instead of jobs", "Users are too broad ('everyone', 'young people')", "Both users have the same job"],
  },
  {
    day: 3, week: 1, minutes: 15,
    title: "Problem before solution",
    concept: "The most common mistake in PM interviews is jumping to a solution. Strong PMs first clarify: who is the user, what is the problem, how painful is it, and what goal are we moving? Only then do ideas make sense.",
    bridge: {
      hospitality: "When a guest complains 'the room is bad', a good manager asks what exactly is wrong before sending housekeeping, an engineer or a room upgrade.",
      sales: "A strong salesperson does discovery before pitching. Pitching a solution before understanding the pain loses deals; it loses interviews too.",
      ops: "You don't add more staff before finding where the delay actually happens. Diagnose first, then fix.",
      support: "A good agent asks questions before giving steps. Fixing the wrong problem wastes everyone's time.",
      general: "A doctor asks questions before writing a prescription. PMs do the same.",
    },
    example: "If asked 'How would you improve Ola?', a strong answer starts: 'Which users, riders or drivers? Which city? Are we trying to grow rides or reduce cancellations?'",
    ask: "How would you improve Google Pay? Answer the way a strong PM would start: don't give features yet, first clarify the user, the problem and the goal.",
    moves: ["Asks or states which user segment", "Names a specific problem and why it matters", "States a goal or metric to move", "Holds back solutions until the problem is clear"],
    traps: ["Lists features immediately", "Picks 'all users'", "No goal or metric"],
  },
  {
    day: 4, week: 1, minutes: 20,
    title: "Map the system: actors and actions",
    concept: "First-principles thinking starts by mapping the system: who are the actors, and what does each one do? A food delivery app has customers, restaurants, delivery partners and the platform. Every product decision helps some actors and can hurt others.",
    bridge: {
      hospitality: "A hotel is a system: guests, front office, housekeeping, kitchen, owners and travel agents. A change in one place, like faster check-in, ripples to housekeeping turnaround.",
      sales: "A deal is a system: the user, the buyer, finance, legal and your own team. Miss one actor and the deal stalls.",
      ops: "You already think in systems: suppliers, warehouses, drivers and customers, each with their own goals and constraints.",
      support: "Behind every ticket is a system: the customer, the agent, engineering, product and billing. Fixes often need several actors to move.",
      general: "Any business has several groups of people who must all win for it to work.",
    },
    example: "When Swiggy shortened delivery promises, customers won, but delivery partners faced more pressure and restaurants had to prepare faster.",
    ask: "Map the actors in Uber or Ola. Name each actor, the main things they do, and one place where helping one actor hurts another.",
    moves: ["Lists all key actors (rider, driver, platform, and others like payment or city)", "Gives each actor's main actions or goals", "Identifies a real tension between two actors", "Explains why the tension matters to the business"],
    traps: ["Forgets drivers or the platform", "Lists actors without actions", "No conflict between actors"],
  },
  {
    day: 5, week: 1, minutes: 15,
    title: "How products make money",
    concept: "Every product has a business model: commission, subscription, ads, product margin, or a mix. The model shapes what the product pushes: an ad-funded app wants your time, a subscription app wants you to stay, a commission app wants more transactions.",
    bridge: {
      hospitality: "Hotels earn from rooms, F&B, events and packages. That's why front desks push upgrades and why OTAs like MakeMyTrip take a commission on each booking.",
      sales: "You know deal value, renewals and upsells. That's subscription revenue, retention and expansion in PM language.",
      ops: "You know cost per order and margins. Unit economics, what a business makes or loses on one order, is the same idea.",
      support: "Support cost per customer matters: if one customer costs more to serve than they pay, the model breaks.",
      general: "Ask of any product: who pays, for what, how often, and what does it cost to serve them?",
    },
    example: "Spotify earns from Premium subscriptions and ads on the free plan. That's why the free plan has ads and skip limits: it nudges people to pay.",
    ask: "Pick one app. Explain how it makes money, who pays, and one product decision the business model explains.",
    moves: ["Names the revenue streams correctly", "Says who pays and for what", "Links one product choice to the business model", "Mentions costs or unit economics"],
    traps: ["Says 'ads' or 'subscriptions' without detail", "Confuses users with payers", "No link to product decisions"],
  },
  {
    day: 6, week: 1, minutes: 15,
    title: "Ask why until you hit something true",
    concept: "First principles means breaking a belief down until you reach facts you can't break further, then building up again. Requests like 'add dark mode' are guesses at solutions. Asking 'why' a few times finds the real need, and the real need often has a better solution.",
    bridge: {
      hospitality: "A guest asks for a different room. Why? It's noisy. Why? It's next to the lift. The real fix might be room allocation rules, not one room change.",
      sales: "A client asks for a discount. Why? Budget is tight. Why? They can't see the ROI. The real fix is proving value, not cutting price.",
      ops: "Deliveries are late. Why? Drivers wait at pickup. Why? Orders aren't packed. The fix is packing time, not more drivers.",
      support: "A customer wants a refund. Why? The feature didn't work. Why? They didn't know a setting existed. The fix is onboarding, not refunds.",
      general: "Take any request and ask 'why' until the answer stops changing.",
    },
    example: "Users asking Instagram for 'chronological feed' were really asking not to miss posts from close friends, which led to features like Close Friends and Favorites.",
    ask: "A user tells Zomato: 'Add a dark mode.' Ask 'why' at least three times out loud, and tell me what the real need might be and a better solution.",
    moves: ["Asks why several times, each answer going deeper", "Reaches a real underlying need", "Proposes a solution for the need, not the request", "Says how to check the guess with users"],
    traps: ["Stops at the first why", "Just builds what was asked", "Invents a need with no link to the request"],
  },
  {
    day: 7, week: 1, minutes: 30, fieldwork: true,
    title: "Fieldwork: talk to two real users",
    concept: "PMs learn by talking to users. Ask about their real past behaviour, not opinions about the future: 'Tell me about the last time you…' beats 'Would you use…?'.",
    bridge: {
      hospitality: "Like a guest feedback chat at check-out, but you're curious, not defensive.",
      sales: "Like discovery calls, without pitching anything.",
      ops: "Like a floor walk, but you ask people how they actually work.",
      support: "Like a long support call where you only ask questions.",
      general: "Two short, curious conversations with people who use a product you like.",
    },
    example: "Ask two friends: 'Tell me about the last time you ordered groceries online. What happened? What was annoying?'",
    ask: "Talk to two people about the last time they used a food or grocery delivery app. Then tell me: who they were, what happened, their biggest frustration, and what surprised you.",
    moves: ["Describes two real people and their context", "Reports real past behaviour, not opinions", "Names a clear frustration in their words", "Draws one insight or surprise", "Suggests what a PM could do next"],
    traps: ["Asked 'would you use…' questions", "Only opinions, no stories", "No insight drawn"],
  },

  // ---------------- Week 2: Metrics and systems ----------------
  {
    day: 8, week: 2, minutes: 15,
    title: "The north star metric",
    concept: "A north star is one number that grows only when users get real value, again and again. Revenue follows it but isn't it. A good north star is hard to fake: discounts, spam or tricks shouldn't be able to push it up without real value.",
    bridge: {
      hospitality: "For a hotel, 'repeat guests per month' says more about real value than 'rooms sold', which you can push with big discounts.",
      sales: "'Customers still active after a year' tells you more than 'deals closed this month'.",
      ops: "'Orders delivered on time and complete' beats 'orders shipped'.",
      support: "'Issues solved on first contact' beats 'tickets closed'.",
      general: "Ask: if this number doubles, are users definitely better off?",
    },
    example: "For Swiggy, 'weekly orders delivered on time' is better than 'app downloads': downloads can grow while nobody orders.",
    ask: "Pick a north star metric for Duolingo. Say why it reflects real value for learners, and why two other tempting metrics would be worse.",
    moves: ["Picks one clear metric tied to user value", "Explains why it can't be easily faked", "Rejects at least one vanity or money metric with a reason", "Mentions frequency or time window"],
    traps: ["Picks revenue or downloads", "Picks several metrics", "No reason given"],
    practice: { href: "/kpi", label: "Build a KPI tree", auto: ["kpi:"] },
  },
  {
    day: 9, week: 2, minutes: 20,
    title: "KPI trees: break the big number down",
    concept: "Every big number is made of smaller numbers. Orders = active users × orders per user. Active users = new users + returning users. A KPI tree breaks the north star into drivers a team can actually move. It's how PMs find problems and ideas.",
    bridge: {
      hospitality: "Hotel revenue = rooms available × occupancy × average room rate. That's RevPAR, a KPI tree you already know.",
      sales: "Revenue = leads × conversion rate × deal size. Your sales funnel is a KPI tree.",
      ops: "Throughput = number of workers × orders per worker per hour. You've been breaking numbers down for years.",
      support: "Tickets solved = agents × tickets per agent × first-contact resolution rate.",
      general: "Take any number and ask: what two or three smaller numbers multiply or add up to it?",
    },
    example: "Swiggy orders per week = active users × orders per user. Active users depends on new users and repeat users; orders per user depends on selection, speed and price.",
    ask: "Build a KPI tree out loud for Zepto. Start with a north star, then 3 drivers, then 1 or 2 smaller numbers under each driver.",
    moves: ["States a north star", "Gives 3-4 drivers that actually combine into it", "Breaks drivers into smaller numbers a team can move", "Uses multiplication or addition logic where it fits"],
    traps: ["Drivers that don't add up to the north star", "Mixes guardrails like cost into the tree", "Too vague: 'engagement', 'growth'"],
    practice: { href: "/kpi/zepto", label: "Build Zepto's KPI tree", auto: ["kpi:zepto"] },
  },
  {
    day: 10, week: 2, minutes: 15,
    title: "Funnels and retention",
    concept: "A funnel is the steps a user goes through: visit, sign up, first use, repeat. Each step loses people. Retention, people coming back, is the truest sign of value. A product with poor retention is a leaky bucket that marketing can't fill.",
    bridge: {
      hospitality: "Enquiry → booking → check-in → return visit. A hotel with no repeat guests depends on endless discounts.",
      sales: "Lead → meeting → proposal → closed → renewed. You already know where deals leak.",
      ops: "Order placed → packed → shipped → delivered. Every step loses some orders.",
      support: "Customers who had a good support experience come back; bad ones churn. Support is a retention lever.",
      general: "Think of any process with steps: where do the most people drop out?",
    },
    example: "Many people install CRED, few link a card, and fewer pay bills every month. The biggest drop shows where to focus.",
    ask: "Describe the funnel for a new user of an app you know, from download to the third use. Where do you think most people drop off, and why?",
    moves: ["Lays out 4-6 clear funnel steps", "Picks the leakiest step with a reason", "Ties it to retention, not just sign-ups", "Suggests how to measure or fix it"],
    traps: ["Stops at sign-up", "No reason for the drop-off", "Jumps to a fix without identifying the step"],
  },
  {
    day: 11, week: 2, minutes: 15,
    title: "Systems thinking: loops and side effects",
    concept: "Products are systems with loops. A reinforcing loop grows itself: more sellers bring more buyers, who bring more sellers. A balancing loop pushes back: surge pricing brings more drivers, which lowers the surge. Every change has second-order effects: what happens next, and after that?",
    bridge: {
      hospitality: "Great reviews bring more guests, which fills the hotel, which can stretch staff and hurt reviews. That's a loop with a limit.",
      sales: "Happy customers give referrals, which bring more customers. But too many deals too fast can overload onboarding and cause churn.",
      ops: "Faster delivery promises bring more orders, which can overload riders and slow delivery. A balancing loop.",
      support: "Fixing a bug reduces tickets, freeing agents to solve harder issues faster, which raises satisfaction.",
      general: "For any change, ask: what happens next, and what happens after that?",
    },
    example: "When Swiggy adds a ₹10 platform fee, revenue rises at first. Next, some price-sensitive users order less. After that, restaurants see fewer orders and may push back on commissions.",
    ask: "Zomato makes delivery free for all orders above ₹199. Walk me through what happens next, then what happens after that, for customers, restaurants and delivery partners.",
    moves: ["Traces first-order effects", "Traces second-order effects", "Covers more than one actor", "Spots a loop (reinforcing or balancing) or a risk"],
    traps: ["Stops at the first effect", "Only thinks about customers", "No risk or downside"],
  },
  {
    day: 12, week: 2, minutes: 15,
    title: "Guardrails and trade-offs",
    concept: "When you push one number, others can break. Guardrail metrics are the numbers that must not get worse while you grow: complaints, delivery time, rider pay, cancellations. Naming the trade-off out loud, and choosing on purpose, is what interviewers listen for.",
    bridge: {
      hospitality: "Pushing occupancy with discounts can lower average rate and stretch housekeeping. A good manager watches both.",
      sales: "Hitting a quarter target with heavy discounts can hurt margins and renewals. Margin is the guardrail.",
      ops: "Pushing speed can raise errors. Error rate is the guardrail on speed.",
      support: "Cutting call time can lower first-contact resolution. Resolution is the guardrail.",
      general: "For every goal, ask: what could we break while chasing it?",
    },
    example: "When Zepto pushes 10-minute delivery, guardrails include rider safety, wrong or missing items and losses per order.",
    ask: "Instagram wants more time spent on Reels. Name two guardrail metrics you'd watch, and one trade-off you'd accept or reject, with your reason.",
    moves: ["Names two relevant guardrails", "Explains what each protects", "States a clear trade-off and a decision", "Gives a reason tied to users or the business"],
    traps: ["Guardrails unrelated to the goal", "Avoids choosing", "No reason"],
  },
  {
    day: 13, week: 2, minutes: 15,
    title: "Experiments: how PMs know what worked",
    concept: "An A/B test shows two versions to two random groups and compares one main metric. Decide the success metric and guardrails before the test, run it long enough, and beware of changes that win this week but hurt next month.",
    bridge: {
      hospitality: "Like trying a new breakfast menu in one restaurant and comparing it with another for two weeks, with the same type of guests.",
      sales: "Like testing two email subject lines on similar leads and comparing reply rates.",
      ops: "Like trying a new packing method on one shift and comparing errors with another.",
      support: "Like testing a new help article on half the users and comparing ticket volume.",
      general: "Change one thing for a random half, keep the other half the same, compare.",
    },
    example: "Flipkart can test a new checkout button on half the users and compare completed orders, while watching returns as a guardrail.",
    ask: "Swiggy wants to test showing delivery fees on the menu page instead of at checkout. How would you design the test: groups, the main metric, guardrails and how long?",
    moves: ["Describes random control and test groups", "Picks one main success metric", "Names a guardrail", "Mentions duration or sample size and novelty effects"],
    traps: ["No control group", "Many success metrics", "Ignores side effects"],
  },
  {
    day: 14, week: 2, minutes: 30, fieldwork: true,
    title: "Fieldwork: mine 50 app reviews",
    concept: "Play Store and App Store reviews are free user research. Read 50 recent reviews, group the complaints, count them, and you'll find the product's biggest problems, often before the company admits them.",
    bridge: {
      hospitality: "Like reading a month of TripAdvisor reviews and counting how many mention noise, food or staff.",
      sales: "Like going through lost-deal notes and counting the reasons.",
      ops: "Like categorising a month of exception reports.",
      support: "Like tagging a week of tickets by issue type. You've done this.",
      general: "Read, group, count, then decide what matters most.",
    },
    example: "Reading Blinkit reviews, you might find 'missing items' mentioned 12 times and 'late delivery' only 4, which changes what to fix first.",
    ask: "Read 50 recent reviews of one app. Tell me the app, the top three complaint groups with rough counts, the one you'd fix first, and which metric it would move.",
    moves: ["Names the app and roughly how many reviews", "Groups complaints into clear themes with counts", "Prioritises one with a reason", "Links it to a KPI-tree metric"],
    traps: ["Lists random complaints without counting", "No prioritisation", "No metric"],
  },

  // ---------------- Week 3: Analytical rounds ----------------
  {
    day: 15, week: 3, minutes: 20,
    title: "Root-cause analysis: the method",
    concept: "When a metric drops, don't guess. First check the data is real. Then ask when and where: sudden or gradual, everywhere or some places, all platforms or one. Then split the metric with the KPI tree to find which part moved. Then form a hypothesis, validate it, fix it and prevent repeats.",
    bridge: {
      hospitality: "If F&B revenue falls, you check if the bills were entered, then which outlet and which days, then covers vs average bill, before blaming the chef.",
      sales: "If bookings drop, you check the CRM data, then which region and segment, then leads vs conversion, before blaming the team.",
      ops: "If on-time delivery falls, you check the scans, then which hub and which hours, then which step got slower.",
      support: "If satisfaction scores fall, you check the survey, then which channel and issue type, then which step changed.",
      general: "Real? When and where? Which part? Why? Fix and prevent.",
    },
    example: "'Swiggy orders fell 15% this week' could be a tracking bug, a festival, an outage, a competitor's offer, or a new fee. The method finds which.",
    ask: "Zomato's orders dropped 10% yesterday compared with the same day last week. Walk me through exactly what you'd check, in order, and why.",
    moves: ["Checks the data is real first", "Asks when and where (time, city, platform)", "Splits orders into drivers (users × orders per user, or by funnel)", "Separates internal changes from external factors", "Ends with validating a hypothesis and a fix"],
    traps: ["Guesses a cause immediately", "Skips data check", "No structure"],
    practice: { href: "/rca", label: "Solve a metric-drop case", auto: ["rca:"] },
  },
  {
    day: 16, week: 3, minutes: 20,
    title: "Root-cause analysis with an interviewer",
    concept: "In a real interview, you must ask for the data. The interviewer reveals facts only when you ask good questions. Structure your questions so each one cuts the possibilities in half.",
    bridge: {
      hospitality: "Like investigating a guest complaint with the duty manager: each question narrows down what really happened.",
      sales: "Like a deal review with your manager: they answer only what you ask.",
      ops: "Like a root-cause meeting after an incident: you ask questions until the cause is clear.",
      support: "Like debugging a customer issue by asking the right questions in order.",
      general: "Ask questions that split the problem in half each time.",
    },
    example: "'Is the drop on Android, iPhone or both?' is a great question because either answer removes half the possibilities.",
    ask: "Uber's bookings in Bengaluru fell 12% this week. What are the first five questions you'd ask the interviewer, in order, and why each one?",
    moves: ["Starts with data validity", "Asks about time and geography", "Asks about platform or user segment", "Asks about internal changes and external events", "Explains why each question narrows it down"],
    traps: ["Asks random questions", "Jumps to causes", "Questions that don't narrow anything"],
    practice: { href: "/interview?mode=rca", label: "Metric-drop mock interview", auto: ["mock:rca"] },
  },
  {
    day: 17, week: 3, minutes: 15,
    title: "Guesstimates: the method",
    concept: "A guesstimate tests how you break an unknown into parts you can reason about. Say the formula first (people × share who use it × how often), state each assumption out loud, calculate simply, then sanity-check the result. The method matters more than the final number.",
    bridge: {
      hospitality: "Estimating breakfast covers: rooms × occupancy × guests per room × share who eat breakfast. You've done this for kitchen planning.",
      sales: "Estimating a territory: number of companies × share that fit × likely conversion × deal size. That's your pipeline maths.",
      ops: "Estimating staff needed: orders per day ÷ orders one person handles per day.",
      support: "Estimating tickets: users × share with a problem × share who contact support.",
      general: "Formula first, then assumptions, then maths, then 'does this feel right?'.",
    },
    example: "Cups of chai sold in Bengaluru per day ≈ people (about 1.3 crore) × share who drink chai outside × cups per day. Say each number and why.",
    ask: "Estimate how many food delivery orders are placed in Bengaluru on a weekday. Say your formula first, then your assumptions, then the number, then a sanity check.",
    moves: ["States the formula before numbers", "Segments the population sensibly", "States each assumption clearly", "Calculates simply", "Sanity-checks the result"],
    traps: ["Jumps straight to a number", "Unrealistic assumptions with no reason", "No sanity check"],
  },
  {
    day: 18, week: 3, minutes: 20,
    title: "Guesstimate practice",
    concept: "Under pressure, use the same frame every time: clarify what exactly to estimate, choose top-down (from population) or bottom-up (from capacity), segment, calculate, sanity-check. Round numbers are fine.",
    bridge: {
      hospitality: "Bottom-up is like counting from capacity: rooms, seats, tables. Top-down is like starting from city visitors.",
      sales: "Top-down is market size; bottom-up is reps × meetings × conversion.",
      ops: "Bottom-up from capacity: trucks × trips × parcels per trip.",
      support: "Bottom-up from agents: agents × hours × tickets per hour.",
      general: "Pick top-down or bottom-up, then segment.",
    },
    example: "Number of UPI payments in India per day: estimate top-down from smartphone users and payments per user, then check against what you know.",
    ask: "Estimate how many people use Rapido bike taxis in Bengaluru on a weekday. Clarify first, choose an approach, and sanity-check.",
    moves: ["Clarifies what is being estimated", "Chooses and names an approach", "Segments sensibly", "States assumptions with reasons", "Sanity-checks with another angle"],
    traps: ["No clarification", "One big unexplained assumption", "No sanity check"],
    practice: { href: "/interview?mode=guesstimate", label: "Guesstimate mock interview", auto: ["mock:guesstimate"] },
  },
  {
    day: 19, week: 3, minutes: 15,
    title: "Prioritisation: choosing what to build",
    concept: "PMs always have more ideas than time. Score each idea on impact (how much it moves the goal, for how many users) and effort (how hard it is). Do high-impact, low-effort first. Say what you won't do and why: saying no is part of the job.",
    bridge: {
      hospitality: "During peak season you fix what most guests notice first, like slow check-in, before a lobby redesign.",
      sales: "You chase deals with the best value-to-effort ratio, not every lead equally.",
      ops: "You fix the bottleneck that delays the most orders first.",
      support: "You fix the bug behind 30% of tickets before the one behind 1%.",
      general: "Impact versus effort, then say no out loud.",
    },
    example: "For Swiggy, 'fix wrong delivery addresses' may beat 'add AR menus': more users affected, less effort, a direct hit on order completion.",
    ask: "You're the PM for a hotel booking app with three ideas: a loyalty program, faster checkout, and a 360° room view. Which would you build first, and what would you say no to? Explain using impact and effort.",
    moves: ["States the goal first", "Estimates impact and effort for each idea", "Picks one with a clear reason", "Says no explicitly to one, with a reason", "Names how success would be measured"],
    traps: ["No goal", "Picks without comparing", "Tries to do everything"],
  },
  {
    day: 20, week: 3, minutes: 20,
    title: "Metrics interview questions",
    concept: "'How would you measure success of X?' Answer with: the goal of the feature, the north star it serves, 2-3 input metrics, one guardrail, and how you'd read the results. Avoid vanity metrics like clicks or downloads alone.",
    bridge: {
      hospitality: "A new spa launch: success is guests who book and return, not people who walked past the spa.",
      sales: "A new sales playbook: success is win rate and deal size, not number of calls made.",
      ops: "A new routing tool: success is on-time delivery and cost per order, not 'tool usage'.",
      support: "A chatbot: success is issues solved without an agent and satisfaction, not chats started.",
      general: "Goal → north star → inputs → guardrail.",
    },
    example: "For Instagram's Close Friends, success isn't 'lists created' but 'stories shared to close friends that get replies'.",
    ask: "How would you measure the success of WhatsApp Communities? Give the goal, a primary metric, two input metrics and one guardrail.",
    moves: ["States the feature's goal", "Picks a primary metric tied to value", "Gives two input metrics", "Names a guardrail", "Avoids vanity metrics"],
    traps: ["Only counts usage", "Too many metrics", "No guardrail"],
    practice: { href: "/interview?mode=metrics", label: "Metrics mock interview", auto: ["mock:metrics"] },
  },
  {
    day: 21, week: 3, minutes: 30, fieldwork: true,
    title: "Fieldwork: watch someone use an app",
    concept: "Watch a person use a product without helping. Ask them to think out loud. Every pause, sigh, wrong tap or question is a product problem. Then prioritise what you saw.",
    bridge: {
      hospitality: "Like watching a guest use the room's TV or AC remote without help. You'll see exactly what's confusing.",
      sales: "Like sitting in on a customer demo where they drive.",
      ops: "Like watching a new worker do a task the first time.",
      support: "Like screen-sharing with a confused customer, but you stay silent.",
      general: "Give a task, stay quiet, take notes.",
    },
    example: "Ask a parent to book a train ticket on IRCTC while you watch. Note every pause.",
    ask: "Watch someone complete one task on an app (for example, booking a ride or paying a bill). Tell me the task, where they struggled, your top problem, and what you'd change first and why.",
    moves: ["Names the task and person", "Describes specific moments of struggle", "Picks the biggest problem with a reason", "Suggests a fix and a metric to check it"],
    traps: ["Helped the user", "Only general opinions", "No prioritisation"],
  },

  // ---------------- Week 4: Product sense, strategy and your story ----------------
  {
    day: 22, week: 4, minutes: 20,
    title: "Product design: the method",
    concept: "For 'design X for Y' or 'improve X': clarify the goal, pick one user segment, list their pain points, choose the most important one, brainstorm three solutions, prioritise one, define success and a guardrail, and name the trade-off. Structure is what's being graded.",
    bridge: {
      hospitality: "Designing a better check-in: pick a guest type (business traveller), list their pains, pick 'waiting in line', brainstorm, choose, and measure check-in time and satisfaction.",
      sales: "Like building a pitch for one persona: their pains, your best answer, how you'll measure success.",
      ops: "Like redesigning a process: one bottleneck, three options, pick one, measure.",
      support: "Like improving a help flow for one type of customer issue.",
      general: "Goal → user → pain → solutions → pick → measure → trade-off.",
    },
    example: "'Improve Google Maps for auto-rickshaw users in India' starts by choosing the user (rider or driver), then their biggest pain.",
    ask: "Design a feature to help first-time investors on Groww make their second investment. Walk through goal, user, pain point, three solutions, your pick, and how you'd measure it.",
    moves: ["States the goal", "Picks one specific user segment", "Lists pains and picks the biggest", "Brainstorms at least three solutions", "Prioritises one with a reason", "Defines success and a guardrail"],
    traps: ["Jumps to one feature", "Too many users", "No metric or trade-off"],
  },
  {
    day: 23, week: 4, minutes: 25,
    title: "Product design practice",
    concept: "In a real round the interviewer will push back. Hold your structure, adapt when given new information, and keep tying ideas back to the user and the goal.",
    bridge: {
      hospitality: "Like handling a demanding guest: stay calm, ask questions, adapt the plan.",
      sales: "Like handling objections mid-pitch without losing the thread.",
      ops: "Like re-planning when a truck breaks down: adapt but keep the goal.",
      support: "Like an escalation: the customer adds new information and you adjust.",
      general: "Keep the structure, adapt the content.",
    },
    example: "If the interviewer says 'assume budget is tight', drop the expensive idea and say why your next pick still serves the goal.",
    ask: "Design a product to help small kirana stores compete with quick-commerce apps. Go step by step, as in an interview.",
    moves: ["Clarifies goal and user", "Uses a clear structure", "Picks pains from the user's world", "Prioritises a solution", "Defines success and trade-offs"],
    traps: ["Generic ideas", "No structure", "Ignores constraints"],
    practice: { href: "/interview?mode=design", label: "Product design mock interview", auto: ["mock:design"] },
  },
  {
    day: 24, week: 4, minutes: 20,
    title: "Strategy and competition",
    concept: "Strategy is choosing where to play and how to win. Ask: what does the company have that others can't copy easily (a moat: network effects, brand, data, cost, habits)? Should it enter a market, build or partner, defend or attack?",
    bridge: {
      hospitality: "Why does Taj charge more than a new hotel next door? Brand, service and loyalty: that's a moat.",
      sales: "You've seen deals won on relationships and trust even against cheaper competitors. That's a moat too.",
      ops: "A company with the cheapest, fastest supply chain can underprice rivals. Cost is a moat.",
      support: "Great service builds loyalty that rivals struggle to copy.",
      general: "What's hard to copy, and where should we play?",
    },
    example: "Should Swiggy launch a separate app for 10-minute food? Consider user demand, cannibalisation, kitchen network and the competition with Zomato and Zepto.",
    ask: "Should PhonePe launch a credit card? Give your recommendation with reasons about users, business model, competition and risks.",
    moves: ["Gives a clear recommendation", "Considers users and demand", "Considers the business model and economics", "Considers competition and moats", "Names risks and how to test cheaply"],
    traps: ["No clear answer", "Only one angle", "Ignores risks"],
    practice: { href: "/build", label: "Run a startup simulation", auto: ["game:build:"] },
  },
  {
    day: 25, week: 4, minutes: 20,
    title: "AI product sense",
    concept: "AI features need extra thinking: what job does the AI do for the user, what happens when it's wrong, how do users trust it, and how do you measure quality? Start from the user's problem, not 'let's add AI'.",
    bridge: {
      hospitality: "Like a concierge recommending restaurants: useful only if it's usually right and admits when it isn't sure.",
      sales: "Like an AI that drafts follow-up emails: helpful if accurate, harmful if it invents promises.",
      ops: "Like AI demand forecasts: great until a festival breaks the pattern. You need a fallback.",
      support: "Like a chatbot: it must hand over to a human when it can't help.",
      general: "What does the AI do, what if it's wrong, how do we measure it?",
    },
    example: "An AI that writes product descriptions for Meesho sellers saves time, but wrong sizes or materials create returns. Quality checks and seller review matter.",
    ask: "Design an AI feature for Swiggy that helps users decide what to order. Cover the user problem, how it works, what happens when it's wrong, and how you'd measure it.",
    moves: ["Starts from a real user problem", "Explains what the AI does simply", "Handles errors and trust", "Defines success and quality metrics", "Mentions a risk like privacy or bias"],
    traps: ["Starts from 'add AI'", "Ignores wrong answers", "No metrics"],
  },
  {
    day: 26, week: 4, minutes: 25,
    title: "Your PM story",
    concept: "'Tell me about yourself' and 'Why PM?' decide many interviews for switchers. A strong story connects your past work to PM skills with real numbers, shows a moment you thought like a PM, and explains why product now. Use situation, task, action, result.",
    bridge: {
      hospitality: "Guest empathy, service recovery, running operations under pressure: translate each into user focus, problem-solving and execution, with numbers.",
      sales: "Customer discovery, objection handling and pipeline maths: translate into user research, prioritisation and metrics.",
      ops: "Bottlenecks, process design and metrics: translate into systems thinking and execution.",
      support: "Patterns in tickets, empathy and cross-team fixes: translate into user insight and root-cause analysis.",
      general: "Find the moments you thought like a PM before you had the title.",
    },
    example: "An example shape (use your own facts): 'At my hotel, late check-outs caused long waits for arriving guests. I mapped the flow, changed the order rooms were cleaned and cut the average wait by about half. That's when I realised I love solving systems problems for users.'",
    ask: "Tell me about yourself and why you want to be a PM, in about 90 seconds. Use one real story with a number.",
    moves: ["Clear arc from past to PM", "One specific story with situation, action and result", "A real number or outcome", "Links past skills to PM skills", "A believable 'why now'"],
    traps: ["Reads the CV", "No story or numbers", "Generic 'I love tech' reason"],
    practice: { href: "/interview?mode=story", label: "'Your PM story' mock interview", auto: ["mock:story"] },
  },
  {
    day: 27, week: 4, minutes: 20,
    title: "The one-page spec",
    concept: "A spec (often called a PRD) explains the problem, the users, the goal and metric, the solution at a high level, what's out of scope, and the risks. One clear page beats ten vague ones. Writing it forces clear thinking.",
    bridge: {
      hospitality: "Like a standard operating procedure for a new service, but starting with why guests need it.",
      sales: "Like a proposal: the client's problem, your solution, the outcome, the scope.",
      ops: "Like a process change document: problem, new flow, metrics, risks.",
      support: "Like an escalation write-up that gets engineering to act.",
      general: "Problem, user, goal, solution, out of scope, risks.",
    },
    example: "A one-page spec for 'Reorder in one tap' on Zepto: problem (repeat orders take too long), users (weekly shoppers), goal (repeat orders per user), out of scope (subscriptions).",
    ask: "Say your one-page spec out loud for a fix you'd make to an app you use. Cover problem, user, goal and metric, solution, out of scope, and risks.",
    moves: ["Clear problem statement", "Specific user", "Goal with a metric", "High-level solution", "Out of scope stated", "Risks named"],
    traps: ["Starts with the solution", "No metric", "No scope limits"],
    practice: { href: "/practice", label: "Write a teardown with feedback", auto: [] },
  },
  {
    day: 28, week: 4, minutes: 40, fieldwork: true,
    title: "Fieldwork: your spec, shared",
    concept: "Proof of work gets switchers shortlisted. Take a real problem you found in your fieldwork, write the one-page spec, and share it publicly with what you learned.",
    bridge: {
      hospitality: "Like presenting a service improvement to the GM, but to the world, with data.",
      sales: "Like a case study of a deal you won, told as product thinking.",
      ops: "Like a process improvement write-up, posted publicly.",
      support: "Like a 'top issues and fixes' report, framed as product decisions.",
      general: "Real problem, real research, clear thinking, shared.",
    },
    example: "A LinkedIn post: 'I read 50 Blinkit reviews and watched 2 people order. Here's the problem I'd fix first, and how I'd measure it.'",
    ask: "Tell me the problem you chose, the evidence from your fieldwork, your proposed fix, how you'd measure it, and where you shared it.",
    moves: ["A real problem backed by evidence from fieldwork", "A clear fix and metric", "Trade-offs or risks", "Shared publicly"],
    traps: ["No evidence", "Not shared", "No metric"],
  },
  {
    day: 29, week: 4, minutes: 30,
    title: "Full mock interview",
    concept: "Put it all together under time pressure. Clarify, structure, think out loud, use numbers, name trade-offs, and finish with a clear recommendation.",
    bridge: {
      hospitality: "Like a VIP arrival: preparation, calm and structure under pressure.",
      sales: "Like your biggest pitch of the quarter.",
      ops: "Like a peak day: rehearsed process, calm execution.",
      support: "Like a tough escalation call handled well.",
      general: "Calm structure under pressure.",
    },
    example: "Do a full mock in a round type you haven't practised much yet.",
    ask: "Before your mock: in your own words, what will you do in the first 60 seconds of any PM interview answer, and why?",
    moves: ["Clarifying questions first", "States assumptions", "Lays out a structure before diving in", "Plans to check in with the interviewer"],
    traps: ["Starts solving immediately", "No structure"],
    practice: { href: "/interview", label: "Full mock interview", auto: ["mock:"] },
  },
  {
    day: 30, week: 4, minutes: 25,
    title: "Graduation",
    concept: "Look back at how your thinking changed. Compare your day-1 answers with today's, notice your patterns, and plan your next 30 days: more mocks, more fieldwork, more proof.",
    bridge: {
      hospitality: "Like your appraisal: what improved, what's next.",
      sales: "Like a quarter review: wins, gaps and next targets.",
      ops: "Like a process review after a launch.",
      support: "Like reviewing a month of tickets to see what you've fixed.",
      general: "Before, after, next.",
    },
    example: "Take the final assessment and compare it with your day-0 profile on the Progress page.",
    ask: "What are the three biggest ways your thinking has changed in 30 days? Give an example of each, and your plan for the next 30 days.",
    moves: ["Three specific changes", "An example for each", "Honest about remaining gaps", "A concrete next plan"],
    traps: ["Generic statements", "No examples", "No plan"],
  },
];

export const dayByNumber = (n: number) => DAYS.find((d) => d.day === n) ?? null;

/** Map the older background labels (from the interview page) onto the curriculum's bridges. */
export function toBackground(label: string): Background {
  const l = label.toLowerCase();
  if (/hotel|hospitality/.test(l)) return "hospitality";
  if (/sales|business dev|account/.test(l)) return "sales";
  if (/operation|supply/.test(l)) return "ops";
  if (/support|success/.test(l)) return "support";
  return "general";
}
