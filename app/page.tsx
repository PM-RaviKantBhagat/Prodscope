import Link from "next/link";
import InstallApp from "@/components/InstallApp";
import StartButton from "@/components/StartButton";
import { WEEKS } from "@/lib/curriculum";
import { trackSource } from "@/lib/track";

export const dynamic = "force-dynamic";

const LOOP = [
  { icon: "💡", title: "Learn one idea", text: "A first-principles concept in plain words, with a real Indian product as the example. 2 minutes." },
  { icon: "✍️", title: "Write your answer first", text: "Before any hints or options, you think and write. That's where the learning happens." },
  { icon: "🎯", title: "Practise and get feedback", text: "KPI trees, metric drops and an AI interviewer that pushes back and scores you honestly." },
  { icon: "🔁", title: "Reflect and remember", text: "One line on what you'd do differently. Mistakes come back after 1, 3 and 7 days." },
];

const SKILLS = [
  ["Clarify the problem", "Who is the user, what hurts, what's the goal, before any solution"],
  ["Metrics and KPI trees", "Pick a north star and break it into numbers a team can move"],
  ["Root-cause analysis", "\"Orders fell 15%, why?\" answered step by step"],
  ["Guesstimates", "Estimate any number with a clear formula"],
  ["Product sense", "Design and prioritise for real users, with trade-offs"],
  ["Your story", "Turn your past job into a sharp 'why PM' answer"],
];

const BACKGROUNDS = ["Hotels and hospitality", "Sales and business development", "Operations", "Customer success and support", "Marketing", "Analysts and consultants", "Engineers in IT services", "Freshers"];

export default async function Home({ searchParams }: { searchParams: Promise<{ utm_source?: string; utm_campaign?: string }> }) {
  await trackSource(await searchParams);
  return (
    <div className="home">
      <section className="h-hero">
        <div className="h-eyebrow">For people moving into product from non-tech jobs</div>
        <h1>
          Learn to <span className="h-mark">think</span> like a product manager.
        </h1>
        <p className="h-lede">
          A 30-day training ground, 20 minutes a day. You don&rsquo;t just read about product management: you think, write, practise, and get honest
          feedback until structured product thinking becomes a habit. At the end you have proof to show recruiters.
        </p>
        <div className="h-cta">
          <StartButton />
          <a className="btn ghost" href="#days">See the 30 days</a>
        </div>
        <p className="h-free">Free. No sign-up. Works on your phone.</p>
      </section>

      <section className="h-sec">
        <h2>Every day, the same loop</h2>
        <p className="h-sub">Reading about PM doesn&rsquo;t change how you think. Doing it, getting corrected and doing it again does.</p>
        <ol className="h-loop">
          {LOOP.map((s, i) => (
            <li key={s.title}>
              <span className="h-loop-n">{i + 1}</span>
              <span className="h-loop-i" aria-hidden="true">{s.icon}</span>
              <b>{s.title}</b>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="h-sec">
        <h2>What you&rsquo;ll be able to do</h2>
        <p className="h-sub">The six skills PM interviews in India actually test. You see your starting level on day 1 and your growth on day 30.</p>
        <div className="h-skills">
          {SKILLS.map(([t, d]) => (
            <div key={t}><b>{t}</b><span>{d}</span></div>
          ))}
        </div>
      </section>

      <section className="h-sec" id="days">
        <h2>The 30 days</h2>
        <div className="h-weeks">
          {WEEKS.map((w) => (
            <div key={w.n} className="h-week">
              <small>Week {w.n}</small>
              <b>{w.title}</b>
              <span>{w.goal}</span>
            </div>
          ))}
        </div>
        <p className="h-sub">Every seventh day is real fieldwork: talking to users, mining app reviews, watching someone use an app, and writing a one-page spec. Real work you can show recruiters. Proof beats certificates.</p>
      </section>

      <section className="h-sec h-who">
        <h2>Built for your background</h2>
        <p className="h-sub">You already understand customers and how businesses run. What&rsquo;s missing is the structure, the language and the proof. That&rsquo;s what this builds.</p>
        <div className="kb-chips">{BACKGROUNDS.map((b) => <span key={b}>{b}</span>)}</div>
        <blockquote className="h-founder">
          &ldquo;I studied hotel management and worked in five-star hotels and B2B sales before moving into product. I built Prodscope as the practice
          ground I wished I had.&rdquo;
          <cite>Ravi Kant Bhagat, founder</cite>
        </blockquote>
      </section>

      <section className="h-sec h-final">
        <h2>Start with day 1 today.</h2>
        <StartButton />
        <div className="h-more">
          <span>Want to practise something specific?</span>
          <Link href="/kpi">KPI trees</Link>
          <Link href="/rca">Metric drops</Link>
          <Link href="/interview">Mock interview</Link>
          <Link href="/library">Library of 200 teardowns</Link>
        </div>
        <InstallApp />
      </section>
    </div>
  );
}
