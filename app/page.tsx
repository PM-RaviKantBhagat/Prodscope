import Link from "next/link";
import InstallApp from "@/components/InstallApp";
import TeardownForm from "@/components/TeardownForm";
import Tilt3D from "@/components/Tilt3D";
import Hero3D from "@/components/Hero3D";
import Reveal from "@/components/Reveal";
import { FREE_PER_PERSON_PER_DAY } from "@/lib/limits";
import { trackSource } from "@/lib/track";

export const dynamic = "force-dynamic";

type UseCase = { href: string; icon: string; title: string; text: string; cta: string; tone: string };

const USE_CASES: UseCase[] = [
  { href: "/path", icon: "🧭", title: "Think like a PM in 30 days", text: "A guided daily path, 15-25 minutes a day: first-principles thinking in weeks 1-2, interview rounds in weeks 3-4. Built for people from hotels, sales, ops, support and other non-tech jobs.", cta: "Start the path", tone: "indigo" },
  { href: "#start", icon: "🔍", title: "Tear down any product", text: "Enter a company and website. Get personas, journeys, business model, north star and KPI tree.", cta: "Start a teardown", tone: "indigo" },
  { href: "/play", icon: "🎮", title: "Play as the PM", text: "Run Zepto, Spotify or 200 other products. Make the calls. Wrong ones cost a life.", cta: "Start playing", tone: "violet" },
  { href: "/kpi", icon: "🌳", title: "Learn to build KPI trees", text: "One question at a time: which number moves this one? Earn stars, keep a streak, and see the tree in 3D.", cta: "Build a tree", tone: "lime" },
  { href: "/rca", icon: "🚨", title: "Solve a metric drop", text: "\"Orders fell 15%. Why?\" Dig through real data in 6 steps, the way interviewers expect.", cta: "Solve a case", tone: "red" },
  { href: "/interview", icon: "🎤", title: "AI mock interview", text: "An AI interviewer asks, pushes back and scores your thinking on 6 skills. Five round types.", cta: "Start an interview", tone: "sky" },
  { href: "/build", icon: "🚀", title: "Build a startup", text: "Take a product from idea to profit. Watch cash, users, trust and team.", cta: "Build one", tone: "pink" },
  { href: "/learn", icon: "🧠", title: "Learn PM skills", text: "Short daily lessons on users, money, metrics and product sense.", cta: "Start a lesson", tone: "amber" },
  { href: "/practice", icon: "✍️", title: "Practise for interviews", text: "Write your own teardown and get AI feedback like a real interview.", cta: "Practise now", tone: "green" },
  { href: "/compare?a=zepto&b=blinkit", icon: "⚖️", title: "Compare two products", text: "Put two products side by side: users, model, metrics and moats.", cta: "Compare", tone: "teal" },
  { href: "/videos", icon: "🎬", title: "Watch video teardowns", text: "Learn how real products work in short video breakdowns.", cta: "Watch", tone: "red" },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ utm_source?: string; utm_campaign?: string }> }) {
  await trackSource(await searchParams);
  return (
    <>
      <section className="usecases" id="use-cases" aria-labelledby="uc-title">
        <div className="uc-bg" aria-hidden="true">
          <i className="orb o1" /><i className="orb o2" /><i className="orb o3" />
        </div>
        <div className="uc-intro">
          <span className="uc-eyebrow">Prodscope · everything for aspiring PMs</span>
          <h1 id="uc-title" aria-label="What do you want to do today?">
            {"What do you want to do".split(" ").map((w, i) => (
              <span key={i} className="word" aria-hidden="true" style={{ "--w": i } as React.CSSProperties}>{w} </span>
            ))}
            <span className="word shine" aria-hidden="true" style={{ "--w": 5 } as React.CSSProperties}>today?</span>
          </h1>
          <p className="lede">Pick a goal. Every tool is free, and you don&rsquo;t need an account.</p>
        </div>
        <Link href="/today" className="wo-banner">
          <span className="wo-banner-icon" aria-hidden="true">🔥</span>
          <span><b>Your 10-minute PM workout</b><small>One idea, one KPI tree, five flashcards and one interview question. New every day.</small></span>
          <span className="wo-banner-go">Start today&rsquo;s →</span>
        </Link>

        <ul className="uc-grid">
          {USE_CASES.map((u, i) => (
            <li key={u.href} style={{ "--i": i } as React.CSSProperties}>
              <Tilt3D className={`uc-card tone-${u.tone}`}>
                <Link href={u.href} className="uc-link">
                  <span className="uc-icon" aria-hidden="true">{u.icon}</span>
                  <h2>{u.title}</h2>
                  <p>{u.text}</p>
                  <span className="uc-cta">{u.cta} <span aria-hidden="true">→</span></span>
                </Link>
              </Tilt3D>
            </li>
          ))}
        </ul>
        <div className="uc-foot">
          <span>200 products ready to study. Find any of them from the search bar above.</span>
          <InstallApp />
        </div>
      </section>

      <Reveal as="section" className="hero hero3d" id="start">
        <div>
          <span className="uc-eyebrow">AI teardown</span>
          <h2 className="hero-title">Tear down any product like a PM.</h2>
          <p className="lede">
            Enter a company and its website. Get personas, pain points, user journeys, business model, competitors, a north star
            metric with its KPI tree, and ideas to make it better.
          </p>
          <TeardownForm freePerDay={FREE_PER_PERSON_PER_DAY} />
        </div>
        <Hero3D />
      </Reveal>
    </>
  );
}
