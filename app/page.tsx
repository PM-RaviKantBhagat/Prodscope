import Link from "next/link";
import Hero3D from "@/components/Hero3D";
import InstallApp from "@/components/InstallApp";
import Reveal from "@/components/Reveal";
import Tilt3D from "@/components/Tilt3D";
import StartButton from "@/components/StartButton";
import { CASES } from "@/lib/cases";
import { trackSource } from "@/lib/track";

export const dynamic = "force-dynamic";

const LOOP = [
  { icon: "🧩", title: "Solve a real case, step by step", text: "Support costs, a metric drop, a referral program. You answer one step at a time, out loud or typed." },
  { icon: "🎯", title: "The coach checks every step", text: "Before you move on, you see what was strong, the one gap, and a question that helps you fix it yourself." },
  { icon: "📘", title: "Missing a basic? Learn it in place", text: "CAC, viral coefficient, KPI trees: two minutes, explained from the job you already do. Then retry." },
  { icon: "🔁", title: "Drill your weakest move", text: "Endless 3-minute reps on 200 real products until each move goes from New to Sharp. Mistakes come back for review." },
];

const SKILLS = [
  ["❓ Clarify the goal", "What success means, for whom, by when"],
  ["🧍 Pick the user and their job", "One segment, the progress they want, what blocks them"],
  ["🎯 Choose the metric", "One number that reflects value, plus a guardrail"],
  ["🧮 Write the equation", "Break any goal into user behaviours, two levels deep"],
  ["🔎 Check and split the data", "Find where the change really is"],
  ["🧊 Find the root cause", "Symptom → pattern → the structure behind it"],
  ["🔁 State product outcomes", "Behaviour changes, not features"],
  ["📐 Estimate a number", "Formula, assumptions, sanity check"],
  ["⚖️ Prioritise with trade-offs", "Options, criteria, a choice, what you give up"],
];

const BACKGROUNDS = ["Hotels and hospitality", "Sales and business development", "Operations", "Customer success and support", "Marketing", "Analysts and consultants", "Engineers in IT services", "Freshers"];

export default async function Home({ searchParams }: { searchParams: Promise<{ utm_source?: string; utm_campaign?: string }> }) {
  await trackSource(await searchParams);
  return (
    <div className="home">
      <section className="h-hero">
        <div className="h-orbs" aria-hidden="true"><i /><i /><i /></div>
        <div className="h-hero-text">
        <div className="h-eyebrow">For people moving into product from non-tech jobs</div>
        <h1>
          The practice gym for <span className="h-mark">product thinking</span>.
        </h1>
        <p className="h-lede">
          Courses explain the frameworks. Interviews test whether you can use them on a blank page. Prodscope is where you do the reps: real cases,
          solved step by step, with a coach that stops you at the exact step where your thinking breaks, until it doesn&rsquo;t.
        </p>
        <div className="h-cta">
          <StartButton />
          <Link className="btn ghost" href="/path">Start the PM path</Link>
        </div>
        <p className="h-free">Free. No sign-up. Speak or type. Works on your phone.</p>
        </div>
        <Reveal className="h-hero-3d"><Hero3D /></Reveal>
      </section>

      <section className="h-sec">
        <h2>How a session works</h2>
        <p className="h-sub">Reading about PM doesn&rsquo;t change how you think. Doing it, getting corrected at the right moment and doing it again does.</p>
        <ol className="h-loop stagger">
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
        <h2>Nine thinking moves</h2>
        <p className="h-sub">Every PM case and interview is a mix of these. You level up each one from New to Sharp, and can show it on your public proof page.</p>
        <div className="h-skills">
          {SKILLS.map(([t, d]) => (
            <div key={t}><b>{t}</b><span>{d}</span></div>
          ))}
        </div>
      </section>

      <section className="h-sec" id="cases">
        <h2>Cases to start with</h2>
        <div className="h-weeks">
          {CASES.map((c) => (
            <Tilt3D key={c.slug} max={8}>
              <Link href={`/cases/${c.slug}`} className="h-week">
                <span className="h-case-i" aria-hidden="true">{c.icon}</span>
                <small>{c.level} · {c.minutes} min</small>
                <b>{c.title}</b>
                <span>{c.company}: {c.skills}</span>
              </Link>
            </Tilt3D>
          ))}
        </div>
        <p className="h-sub">Plus endless drills on 200 real products, 19 basics explained from your job, the KPI tree and root-cause card games, Build a startup, and a library of 200 product teardowns with video teardowns.</p>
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
        <h2>Your first case takes 25 minutes.</h2>
        <StartButton />
        <div className="h-more">
          <span>Want to practise something specific?</span>
          <Link href="/path">The PM path</Link>
          <Link href="/drills">Drills</Link>
          <Link href="/basics">The basics</Link>
          <Link href="/kpi">KPI tree game</Link>
          <Link href="/rca">Root-cause game</Link>
          <Link href="/build">Build a startup</Link>
          <Link href="/videos">Video teardowns</Link>
          <Link href="/library">200 teardowns</Link>
        </div>
        <InstallApp />
      </section>
    </div>
  );
}
