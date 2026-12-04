/** What a shared result says. Kept small and text-only so anyone can make a link, and nothing private is in it. */
export type ShareKind = "kpi" | "rca" | "mock" | "path" | "streak";
export type ShareParams = { k: ShareKind; c?: string; s?: string; slug?: string };

const clean = (v: unknown, max = 60) => String(v ?? "").replace(/[<>]/g, "").slice(0, max);

export function readShare(sp: Record<string, string | string[] | undefined>): ShareParams {
  const k = (["kpi", "rca", "mock", "path", "streak"].includes(String(sp.k)) ? sp.k : "kpi") as ShareKind;
  return { k, c: clean(sp.c), s: clean(sp.s, 12), slug: clean(sp.slug, 60).replace(/[^a-z0-9-]/g, "") };
}

export function shareText(p: ShareParams) {
  const n = Number(p.s) || 0;
  switch (p.k) {
    case "kpi":
      return { title: `I built ${p.c}'s KPI tree ${"⭐".repeat(Math.min(3, Math.max(1, n)))}`, sub: "From the north star down to what a team works on this week.", cta: p.slug ? `Build ${p.c}'s tree yourself` : "Build a KPI tree", href: p.slug ? `/kpi/${p.slug}` : "/kpi" };
    case "rca":
      return { title: `I found why ${p.c}'s numbers dropped`, sub: "Solved a metric-drop case in 6 steps, the way PM interviewers expect.", cta: "Solve a case yourself", href: p.slug ? `/rca/${p.slug}` : "/rca" };
    case "mock":
      return { title: `I scored ${Math.min(5, n)}/5 in a ${p.c || "PM"} mock interview`, sub: "An AI interviewer pushed back and scored my thinking on 6 skills.", cta: "Try a mock interview", href: "/interview" };
    case "path":
      return { title: `Day ${Math.min(30, n)} of 30: learning to think like a PM`, sub: "A guided daily path from first principles to interview-ready.", cta: "Start the 30-day path", href: "/path" };
    default:
      return { title: `🔥 ${n}-day PM learning streak`, sub: "10 minutes a day of product thinking on Prodscope.", cta: "Start today's workout", href: "/today" };
  }
}

export const shareQuery = (p: ShareParams) => new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
