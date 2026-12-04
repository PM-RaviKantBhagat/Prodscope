import type { MoveId } from "./moves";

/**
 * Original practice cases. Each case is solved one step at a time; every step trains one thinking move.
 * Companies are fictional (similar to real Indian apps) so the numbers can be clean and consistent.
 */
export type CaseStep = {
  id: string;
  move: MoveId;
  prompt: string;
  /** What the coach checks for this step (hidden until after the answer). */
  look: string[];
  /** A strong answer, shown after the step. */
  strong: string[];
  basics: string[];
};

export type Case = {
  slug: string;
  title: string;
  company: string;
  like: string;
  icon: string;
  level: "Starter" | "Core" | "Stretch";
  minutes: number;
  skills: string;
  brief: string;
  data: string[];
  task: string;
  steps: CaseStep[];
  lesson: string;
  /** A teardown in the library for real-world context. */
  teardown?: string;
};

export const CASES: Case[] = [
  {
    slug: "stayeasy-support",
    title: "Support costs are climbing",
    company: "StayEasy",
    like: "a hotel booking app like MakeMyTrip or OYO",
    icon: "🏨",
    level: "Starter",
    minutes: 25,
    skills: "Business vs product outcomes, guesstimates, root cause",
    brief:
      "StayEasy is a hotel booking app in India. Support contacts have grown faster than bookings. The CFO says support now costs ₹1.8 crore a month and wants it down 30% this year, without hurting customer ratings. You are the new PM for the post-booking experience.",
    data: [
      "40,000 bookings a day, steady for 6 months.",
      "Support contacts per 100 bookings: 6 three months ago, 9 today.",
      "Contacts by reason today: refund status 32%, hotel didn't honour booking 18%, money deducted but booking failed 15%, change dates 14%, questions about the hotel (check-in time, parking) 12%, other 9%.",
      "Refund-status contacts were 1.5 per 100 bookings three months ago; now 2.9. A new refund policy launched 3 months ago (refunds now take 5 to 7 days instead of 2).",
      "Average time per contact: 7 minutes. An agent costs ₹30,000 a month. App rating: 4.1.",
    ],
    task: "Work out where the cost comes from and what your roadmap should aim to change.",
    steps: [
      {
        id: "clarify",
        move: "clarify",
        prompt: "Before anything else: what would you clarify with the CFO, and why?",
        look: ["Asks what counts as support cost (agents only, or tools and refunds too)", "Asks the time frame and what must not get worse (ratings, refunds paid on time)", "Asks which channels (calls, chat, email) and whether bots already exist", "Briefly says why each matters"],
        strong: ["Is the ₹1.8 crore only agent salaries, or also tools and goodwill refunds? That decides which lever matters.", "30% by when, and what's the guardrail: app rating, repeat bookings, refund complaints?", "Which channels exist, and is there already a chatbot or self-help? Deflection only counts if the issue is solved.", "Assumption: cost is mostly agent time, so cost moves with contacts × minutes."],
        basics: ["clarifying-questions"],
      },
      {
        id: "estimate",
        move: "estimate",
        prompt: "Quick check on the numbers: roughly how many support agents does StayEasy need today? Formula first, then assumptions, then the maths.",
        look: ["Writes a formula before numbers: bookings × contact rate × minutes ÷ productive minutes per agent", "Uses the given data (40,000 bookings, 9 per 100, 7 minutes)", "Assumes realistic productive time per agent (not 100% of an 8-hour shift) and covers 7 days with shifts", "Sanity-checks against the ₹1.8 crore cost"],
        strong: ["Contacts a day = 40,000 × 9% = 3,600.", "Agent-minutes a day = 3,600 × 7 = 25,200.", "Productive minutes per agent per shift ≈ 8 hours × 60 × 75% ≈ 360, so about 70 agents working each day.", "Covering 7 days with 5.5 working days each, plus peaks, gives roughly 90 to 110 agents.", "Sanity check: 100 agents × ₹30,000 = ₹30 lakh, far below ₹1.8 crore. So either contacts take longer, peaks need many more agents, or most cost is not salaries. Worth asking."],
        basics: ["guesstimates"],
      },
      {
        id: "equation",
        move: "equation",
        prompt: "Write support cost as an equation of things users do, at least two levels deep.",
        look: ["Support cost = contacts × cost per contact (or minutes × cost per minute)", "Contacts = bookings × contact rate", "Splits contact rate by reason (MECE)", "Lowest level is user behaviour or experience, not features"],
        strong: ["Support cost = contacts × minutes per contact × cost per agent-minute.", "Contacts = bookings × contacts per booking.", "Contacts per booking = sum over reasons: refund status + hotel issue + failed payment + date change + hotel questions + other.", "Bookings are steady, so the whole rise is in contact rate, and mostly in one reason."],
        basics: ["kpi-tree", "revenue-equations", "mece"],
      },
      {
        id: "data",
        move: "data",
        prompt: "Now use the data. Where is the biggest gap, and what changed?",
        look: ["Calculates per-100 rates by reason, not only shares", "Spots that refund status went from 1.5 to 2.9 per 100 (most of the rise)", "Connects it to the refund policy change 3 months ago", "Notes the other big buckets (hotel issues, failed payments)"],
        strong: ["Total rose by 3 per 100 bookings (6 to 9).", "Refund status alone rose by 1.4 per 100: about half the increase, from one reason.", "Timing matches the new 5 to 7 day refund policy.", "Next biggest buckets: hotel didn't honour booking (1.6 per 100) and failed payments (1.35 per 100). Hotel questions (about 1.1 per 100) are cheap to deflect with better hotel pages."],
        basics: ["segmentation", "funnels"],
      },
      {
        id: "rootcause",
        move: "rootcause",
        prompt: "Use the iceberg. Why do users contact support about refunds? What's the structure underneath?",
        look: ["Treats the contact as a symptom", "Names the structure: users can't see refund status or timing, and the wait got longer", "Separates anxiety (where is my money?) from real failures", "Says how to confirm (e.g. when in the refund timeline people contact)"],
        strong: ["Event: a user asks where their refund is.", "Pattern: contacts cluster 2 to 5 days after cancelling, since the new policy.", "Structure: the app shows no refund tracker or dates, so asking support is the only way to feel safe.", "Mental model: 'once cancelled, the user's job is done'. For the user it isn't done until the money is back.", "Confirm: plot contacts by days since cancellation."],
        basics: ["iceberg", "five-whys"],
      },
      {
        id: "outcomes",
        move: "outcomes",
        prompt: "Turn this into 3 product outcomes for your roadmap: changes in user behaviour, not features. Which one first, and what's your guardrail?",
        look: ["Outcomes are behaviour changes with a direction", "Each links to a branch of the equation (refunds, hotel issues, payments, questions)", "Prioritises by size × fixability, picks one", "Names a guardrail so contacts don't fall because users gave up"],
        strong: ["1. Fewer users contact support to ask about refund status, because they can track it themselves (largest and growing).", "2. Fewer users contact support with hotel questions, because they find answers before arriving.", "3. Fewer users contact support after a failed payment, because they get instant, trusted confirmation of auto-refund.", "First: refund status. Biggest, clearly caused, mostly an information fix.", "Guardrails: app rating, complaints on social, repeat bookings, and 'contacted again within 7 days'. Never hide the contact button."],
        basics: ["outcomes-vs-outputs", "lagging-leading", "north-star"],
      },
    ],
    lesson: "Support contacts are a symptom. Write cost as an equation, find the reason that grew, and fix the missing information behind it.",
    teardown: "makemytrip",
  },
  {
    slug: "basketly-orders-drop",
    title: "Orders fell 12% this week",
    company: "Basketly",
    like: "a 10-minute grocery app like Blinkit or Zepto",
    icon: "🛒",
    level: "Starter",
    minutes: 25,
    skills: "Root-cause analysis, segmenting data",
    brief: "Basketly is a quick-commerce grocery app in 8 cities. On Monday the CEO messages you: weekly orders fell 12% compared with last week. 'Find out why by tomorrow.'",
    data: [
      "Weekly orders: 21 lakh last week, 18.5 lakh this week.",
      "Android orders: −19%. iOS orders: +1%. Web is tiny.",
      "New users' orders: −3%. Returning users' orders: −14%.",
      "Funnel this week vs last: app opens −1%, add to cart −2%, cart to payment page −1%, payment page to order placed 79% → 63%.",
      "Android app version 5.2 was released last Tuesday. Payment failures on Android rose from 4% to 18% since Wednesday.",
      "No big competitor sale this week. Weather normal.",
    ],
    task: "Find the cause and decide what to do.",
    steps: [
      {
        id: "clarify",
        move: "clarify",
        prompt: "What would you check or clarify before believing the 12% drop?",
        look: ["Checks the drop is real: tracking or dashboard change, data delay", "Checks seasonality or one-off events (holiday, last week unusually high)", "Asks how the metric is defined (placed vs delivered orders) and the time window", "Asks if it's sudden or gradual"],
        strong: ["Is the data real? Any tracking change, dashboard bug or delayed data?", "Was last week unusual (festival, sale), making this week look worse?", "Placed or delivered orders? All cities?", "Sudden drop on one day, or gradual? Sudden points to a release or outage."],
        basics: ["clarifying-questions", "five-whys"],
      },
      {
        id: "data",
        move: "data",
        prompt: "Use the data. Split it and say where the drop is concentrated.",
        look: ["Splits by platform: Android −19% vs iOS flat", "Splits by user type: returning users hit more", "Walks the funnel and finds the step: payment page to order placed", "Uses specific numbers"],
        strong: ["Platform: all of the drop is Android (−19%); iOS is flat.", "Users: returning users fall more, as they make most orders and most use saved payment methods.", "Funnel: opens, carts and reaching payment are flat. The drop is at payment to order placed (79% to 63%).", "So: Android users who reach payment and fail to complete."],
        basics: ["segmentation", "funnels"],
      },
      {
        id: "rootcause",
        move: "rootcause",
        prompt: "What's the most likely root cause, internal or external? How would you confirm it?",
        look: ["Points to Android release 5.2 breaking payments (internal)", "Uses timing (release Tuesday, failures from Wednesday)", "Rules out external causes using the data (no competitor sale, weather normal, iOS flat)", "Proposes a confirmation: failures by app version, payment method, error codes"],
        strong: ["Internal cause: Android version 5.2 likely broke a payment flow.", "Timing fits: release Tuesday, payment failures 4% to 18% from Wednesday.", "External causes don't fit: iOS is flat, no sale, normal weather.", "Confirm: payment failures by app version (5.1 vs 5.2) and by method (UPI, card) and error code."],
        basics: ["five-whys", "iceberg"],
      },
      {
        id: "prioritise",
        move: "prioritise",
        prompt: "What do you do now, today and this week? Say the trade-offs and how you'll know it's fixed.",
        look: ["Immediate action: roll back or hotfix, or switch users to a working payment path", "Recover lost users: e.g. message users whose payment failed", "Prevent repeats: release checks, staged rollout, payment alerts", "Measures success and a guardrail"],
        strong: ["Today: halt the 5.2 rollout, hotfix or roll back; meanwhile route Android users to the payment method that still works.", "This week: reach users who failed to pay (notification, small apology credit) so they come back.", "Prevention: staged rollouts (5% then 50%), an alert if payment success drops more than 3 points.", "Success: payment-page conversion back near 79% and Android orders recovering. Guardrail: refunds or double charges."],
        basics: ["prioritisation"],
      },
      {
        id: "outcomes",
        move: "outcomes",
        prompt: "One level up: what product outcome should the payments team own so this is caught early next time?",
        look: ["States an outcome as user behaviour, e.g. users who reach payment complete their order", "Links it to the funnel step", "Adds a leading signal or alert", "Not just a feature or process"],
        strong: ["Outcome: users who reach the payment page complete the order (keep it at 79%+ on every platform).", "Leading signal: payment success rate by app version, hourly.", "It's owned by the payments team and reviewed with every release."],
        basics: ["outcomes-vs-outputs", "lagging-leading"],
      },
    ],
    lesson: "Check the data is real, split it until the drop sits in one place, then let timing and segments name the cause.",
    teardown: "blinkit",
  },
  {
    slug: "ridenow-referrals",
    title: "Is the referral program worth it?",
    company: "RideNow",
    like: "a ride-hailing app like Ola or Rapido",
    icon: "🛺",
    level: "Core",
    minutes: 30,
    skills: "Growth loops, viral coefficient, unit economics",
    brief: "RideNow is a ride-hailing app. Funding is tight and leadership wants cheaper growth. The referral program gives ₹100 to both the inviter and the new rider after the first ride. Marketing wants to double the reward to ₹200. You own referrals.",
    data: [
      "50 lakh monthly active riders.",
      "10% of riders send at least one invite in a month; they send 4 invites on average.",
      "8% of invites lead to a first ride.",
      "Referred riders: 25% still ride after 30 days. Riders from other channels: 40%.",
      "Paid ads cost ₹180 per new rider who takes a first ride.",
      "Riders say: 'I forget to share', 'my friends already use Ola', 'the code is hard to find'.",
    ],
    task: "Decide whether to double the reward, and what to change instead.",
    steps: [
      {
        id: "equation",
        move: "equation",
        prompt: "Write new riders from referrals as an equation, and work out the viral coefficient (K).",
        look: ["New riders = active riders × % who invite × invites per inviter × invite conversion", "Calculates new referred riders per month (50 lakh × 10% × 4 × 8% = 1.6 lakh)", "K = 0.1 × 4 × 0.08 = 0.032", "Says what K means"],
        strong: ["Referred first rides a month = riders × share inviting × invites each × conversion.", "= 50 lakh × 10% × 4 × 8% = 1.6 lakh new riders.", "K = 0.1 × 4 × 0.08 = 0.032: every 100 riders bring about 3 new ones a month.", "So referrals help, but they're nowhere near self-sustaining growth."],
        basics: ["viral-coefficient", "kpi-tree"],
      },
      {
        id: "data",
        move: "data",
        prompt: "Compare the cost of a rider who stays from referrals vs paid ads. What does that tell you?",
        look: ["Referral cost per first ride: ₹200 (both sides paid)", "Cost per retained rider: ₹200 ÷ 25% = ₹800 vs paid ₹180 ÷ 40% = ₹450", "Concludes referred riders are currently more expensive per retained rider", "Questions doubling the reward"],
        strong: ["Each referred first ride costs ₹200 (₹100 to each side).", "Only 25% stay, so cost per retained rider ≈ ₹800.", "Paid: ₹180 ÷ 40% ≈ ₹450 per retained rider.", "So today referrals are almost twice as costly per lasting rider. Doubling the reward likely attracts more deal-seekers who don't stay."],
        basics: ["unit-economics", "cohorts"],
      },
      {
        id: "rootcause",
        move: "rootcause",
        prompt: "Why do referred riders leave faster, and why do so few riders invite? Go below the surface.",
        look: ["Reward pulls people who want the ₹100, not the service", "Low participation: invite is hard to find, no natural moment to share", "Friends already have other apps: invite has little new value", "Suggests how to verify (e.g. retention by reward redeemed only)"],
        strong: ["Referred riders leave because many joined for ₹100, took one ride and went back to their usual app.", "Few invite because sharing has no natural moment and the code is buried.", "Structure: the reward pays for a first ride, not for a rider who stays.", "Check: how many referred riders take exactly one ride, and how long after the reward."],
        basics: ["iceberg", "growth-loops"],
      },
      {
        id: "outcomes",
        move: "outcomes",
        prompt: "What product outcomes should the referral program aim for now?",
        look: ["Outcomes tied to each factor: more riders invite, invites convert, referred riders keep riding", "Behaviour changes, not features", "Picks the most important one with a reason"],
        strong: ["More happy riders share at the moment they're delighted (after a good ride).", "More invited friends take a first ride.", "Most important: more referred riders still ride after 30 days. Without that, more referrals just cost more."],
        basics: ["outcomes-vs-outputs"],
      },
      {
        id: "prioritise",
        move: "prioritise",
        prompt: "Give 3 ideas, pick one, say the trade-off, and write a testable hypothesis with a guardrail.",
        look: ["At least 3 distinct ideas tied to the outcomes", "Clear criteria and a pick", "Trade-off named", "Hypothesis: change, users, metric, amount, time; plus a guardrail"],
        strong: ["Ideas: (a) pay the inviter after the friend's 3rd ride, not the 1st; (b) a share prompt after a 5-star ride; (c) a group ride or split-fare feature that naturally invites friends.", "Pick (a): it fixes the cost problem directly and is cheap to build.", "Trade-off: fewer referrals in the short term.", "Hypothesis: if the reward unlocks after 3 rides, referred 30-day retention rises from 25% to 35% within 8 weeks, with referral volume falling no more than 20%.", "Guardrail: cost per retained referred rider stays below paid (₹450)."],
        basics: ["hypothesis", "prioritisation"],
      },
    ],
    lesson: "Judge a growth channel by the cost of users who stay, not users who arrive. A bigger reward can make a bad loop more expensive.",
    teardown: "rapido",
  },
  {
    slug: "fitstart-beginners",
    title: "Beginners quit in week one",
    company: "FitStart",
    like: "a home workout app like Cult.fit",
    icon: "🏃",
    level: "Core",
    minutes: 30,
    skills: "Users and jobs, funnels, hypotheses",
    brief: "FitStart is a home workout app with a ₹399 a month subscription after a 14-day free trial. Leadership wants more trial users to become paying members. You lead the beginner experience.",
    data: [
      "60% of new users say they are beginners.",
      "30-day retention: beginners 18%, experienced users 41%.",
      "Trial to paid: beginners 6%, experienced 19%.",
      "55% of beginners never do a second workout. The default first workout is 30 minutes.",
      "Top beginner reviews: 'too hard', 'didn't know which plan to pick', 'felt guilty after missing days'.",
    ],
    task: "Decide what to change for beginners and how you'll prove it worked.",
    steps: [
      {
        id: "user",
        move: "user",
        prompt: "Who exactly is the user here, and what job are they hiring FitStart for? Write it as When I… but… help me… so I…",
        look: ["Picks beginners specifically and says why (60% of users, worst retention)", "Job is progress, not a feature (feel fitter, build a habit, not feel lost)", "Names the barrier from the data (too hard, confusing, guilt)", "Uses the When/But/Help me/So I format"],
        strong: ["User: beginners, because they're 60% of sign-ups and convert worst.", "When I decide to get fit at home, but workouts feel too hard and I don't know where to start, help me do something small I can finish, so I feel progress and keep going.", "Emotional side: avoid feeling guilty or 'not a fitness person'."],
        basics: ["jtbd", "segmentation"],
      },
      {
        id: "data",
        move: "data",
        prompt: "Where in the beginner journey is the biggest drop, and what does the data suggest?",
        look: ["Identifies the drop between first and second workout (55% never return)", "Links it to the 30-minute default and 'too hard' reviews", "Compares to experienced users", "Suggests what to look at next (completion rate of workout 1)"],
        strong: ["The biggest leak is first to second workout: 55% of beginners stop there.", "The default first workout is 30 minutes and reviews say 'too hard': the first experience may be a failure, not a win.", "Check next: how many beginners finish workout 1, and where they quit inside it."],
        basics: ["funnels", "cohorts"],
      },
      {
        id: "metric",
        move: "metric",
        prompt: "What one metric would you use to judge success for beginners, and what guardrail?",
        look: ["A leading behaviour metric, e.g. beginners completing 3 workouts in the first week", "Explains it predicts trial-to-paid", "Names a guardrail (e.g. injuries or complaints, experienced users' retention, paid conversion)"],
        strong: ["Primary: % of beginners who complete 3 workouts in their first 7 days (an 'aha' habit metric).", "Why: it moves early and should predict 30-day retention and paid conversion. Validate that link in the data.", "Guardrails: trial-to-paid conversion, and experienced users' retention (don't make it worse for them)."],
        basics: ["north-star", "lagging-leading"],
      },
      {
        id: "prioritise",
        move: "prioritise",
        prompt: "Give 3 solution ideas, choose one, and write a testable hypothesis.",
        look: ["Ideas address the cause (too hard, unclear start, guilt)", "Explicit criteria and a choice", "Hypothesis with change, users, metric, amount, time", "Mentions an A/B test with control"],
        strong: ["Ideas: (a) a 10-minute 'starter week' plan chosen for them; (b) a 3-question quiz that picks the plan; (c) 'missed a day? do 5 minutes' instead of guilt streaks.", "Pick (a): directly fixes the hard first workout and the 'which plan' confusion; low effort.", "Hypothesis: if beginners get a 10-minute starter plan by default, the share completing 3 workouts in week 1 rises from about 20% to 30% within 4 weeks.", "Run it as an A/B test: half of new beginners get the starter plan."],
        basics: ["hypothesis", "prioritisation"],
      },
    ],
    lesson: "Find the job and the first failure point. Make the first experience a small win, then measure the habit, not the download.",
    teardown: "cult-fit",
  },
  {
    slug: "learnloop-revenue",
    title: "Grow revenue 20% this year",
    company: "LearnLoop",
    like: "a subscription learning app like Duolingo or PW",
    icon: "📚",
    level: "Stretch",
    minutes: 35,
    skills: "Revenue equations, KPI trees, prioritising levers",
    brief: "LearnLoop is a language learning app: free with ads, or ₹299 a month for Plus (no ads, offline lessons, unlimited practice). The board wants subscription revenue up 20% in 12 months. You're the growth PM.",
    data: [
      "20 lakh monthly active free users.",
      "Each month, 1% of free users upgrade to Plus.",
      "1,00,000 Plus subscribers today.",
      "Monthly churn of Plus subscribers: 9%.",
      "Price: ₹299 a month. Annual plan exists at ₹2,499 but only 5% pick it.",
      "Users who finish 5 lessons in their first week upgrade 3× more often.",
    ],
    task: "Find the levers and pick where to focus.",
    steps: [
      {
        id: "clarify",
        move: "clarify",
        prompt: "What would you clarify about the 20% goal?",
        look: ["Monthly run-rate or total yearly revenue", "Subscriptions only or ads too", "Any constraints (no price rise, margins, market)", "Why each matters"],
        strong: ["20% higher monthly revenue by month 12, or 20% more over the whole year? Very different targets.", "Subscription revenue only, or ads too? Pushing upgrades can lower ad revenue.", "Can we change price? Any markets off-limits?"],
        basics: ["clarifying-questions"],
      },
      {
        id: "equation",
        move: "equation",
        prompt: "Write subscription revenue as an equation two levels deep.",
        look: ["Revenue = subscribers × average revenue per subscriber", "Subscribers next month = current × (1 − churn) + new upgrades", "New upgrades = free MAU × upgrade rate", "Average revenue depends on mix of monthly and annual and price"],
        strong: ["Monthly revenue = paying subscribers × average revenue per subscriber.", "Subscribers next month = subscribers × (1 − churn) + free users × upgrade rate.", "Upgrade rate depends on activation (5 lessons in week 1) and the paywall moments.", "Average revenue = price × mix of monthly vs annual (annual = ₹208 a month but stays longer)."],
        basics: ["revenue-equations", "kpi-tree"],
      },
      {
        id: "data",
        move: "data",
        prompt: "Where does the subscriber base settle if nothing changes? Which lever moves it most: upgrades or churn?",
        look: ["Steady state = new per month ÷ churn = 20,000 ÷ 9% ≈ 2.2 lakh", "Notes the base is growing toward that, so some growth comes anyway", "Compares effects: churn 9% → 7% moves steady state to about 2.9 lakh; upgrades 1% → 1.2% to about 2.7 lakh", "Picks a lever with reasoning"],
        strong: ["New subscribers a month = 20 lakh × 1% = 20,000. Lost a month = 9% of the base.", "Base settles where 20,000 = 9% × base: about 2.2 lakh. Today it's 1 lakh, so it's still growing, as long as the inputs hold.", "Churn 9% → 7%: steady state about 2.9 lakh. Upgrades 1% → 1.2%: about 2.7 lakh.", "Both matter; churn is the bigger lever per point, and annual plans reduce churn too."],
        basics: ["cohorts", "unit-economics"],
      },
      {
        id: "outcomes",
        move: "outcomes",
        prompt: "List the product outcomes you'd put on the roadmap, linked to the equation.",
        look: ["Behaviour changes tied to churn, upgrades and plan mix", "Uses the activation insight (5 lessons in week 1)", "No features listed as outcomes"],
        strong: ["More new free users finish 5 lessons in their first week (drives upgrades).", "More free users upgrade at the moment they hit a Plus need (offline, unlimited practice).", "Fewer Plus subscribers cancel in their first 2 months.", "More new subscribers choose the annual plan."],
        basics: ["outcomes-vs-outputs"],
      },
      {
        id: "prioritise",
        move: "prioritise",
        prompt: "Pick one outcome to focus on first. Give ideas, the trade-off, and a guardrail.",
        look: ["Clear choice with criteria", "Ideas that fit the outcome", "Trade-off named (e.g. annual discount lowers price per month)", "Guardrail (ad revenue, refunds, learning outcomes)"],
        strong: ["Focus: early churn plus annual mix. Biggest lever per point and fast to test.", "Ideas: show progress and streaks at the 3-week mark; offer annual at a moment of success; pause instead of cancel.", "Trade-off: annual plans cut the monthly price, so the revenue gain must come from people staying.", "Guardrails: refund requests, lesson completion (don't trap people), and ad revenue from free users."],
        basics: ["prioritisation", "hypothesis"],
      },
    ],
    lesson: "Write the revenue equation, find where the base settles, and compare levers with numbers before picking ideas.",
    teardown: "duolingo",
  },
  {
    slug: "food-orders-guesstimate",
    title: "How many food orders in Bengaluru?",
    company: "Guesstimate",
    like: "a classic interview estimate",
    icon: "🍛",
    level: "Starter",
    minutes: 15,
    skills: "Guesstimates",
    brief: "An interviewer asks: 'Estimate how many food delivery orders are placed in Bengaluru on a normal weekday.'",
    data: ["No data given: you make reasonable assumptions.", "Useful known facts: Bengaluru has about 1.4 crore people. Most food delivery users are aged 18 to 45 and live in the city's urban core."],
    task: "Estimate the number with clear logic.",
    steps: [
      {
        id: "clarify",
        move: "clarify",
        prompt: "What would you clarify first, and what assumptions do you state?",
        look: ["All apps or one app", "Weekday, food only (not groceries)", "Orders placed, not items or users", "States assumptions out loud"],
        strong: ["All apps combined, food only (not grocery), orders placed, on a normal weekday.", "Assume: urban Bengaluru, people ordering for themselves or a household."],
        basics: ["clarifying-questions", "guesstimates"],
      },
      {
        id: "estimate",
        move: "estimate",
        prompt: "Write the formula, put in numbers with reasons, and calculate.",
        look: ["Formula first: people × share in age band × share who order × orders per week ÷ 7 (or a household approach)", "Each assumption has a reason", "Maths is correct", "Lands in a defensible range"],
        strong: ["Orders a day = population × share aged 18-45 × share who order food online × orders per user per week ÷ 7.", "1.4 crore × 50% = 70 lakh people aged 18 to 45.", "About 30% order food online at least sometimes: 21 lakh users.", "Average 2 orders a week (heavy and light users mixed): 42 lakh a week, so about 6 lakh a day.", "Weekdays slightly below weekends: say 5 to 6 lakh orders."],
        basics: ["guesstimates"],
      },
      {
        id: "check",
        move: "estimate",
        prompt: "Sanity-check your answer. How would you know if it's way off?",
        look: ["Compares with a known reference (restaurants, riders, national numbers)", "Checks per-restaurant or per-rider plausibility", "Adjusts or defends the estimate"],
        strong: ["Riders: if a rider does about 20 orders a day, 6 lakh orders need 30,000 riders. Plausible for a big metro.", "Restaurants: if 15,000 restaurants are active, that's about 40 orders each a day. Plausible for popular ones, high for small ones, so maybe the true number is a bit lower.", "Conclusion: 4 to 6 lakh a day, with the logic shown."],
        basics: ["guesstimates"],
      },
    ],
    lesson: "Structure first, numbers second, sanity check last. The logic is the answer.",
    teardown: "swiggy-instamart",
  },
];

export const caseBySlug = (slug: string) => CASES.find((c) => c.slug === slug);
