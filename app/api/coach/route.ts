import { BadKeyError, BusyError, assessAnswers, coachAnswer, coachRetry, type Assessment, type CoachFeedback, type RetryFeedback } from "@/lib/ai";
import { BACKGROUNDS, dayByNumber } from "@/lib/curriculum";
import { checkQuota } from "@/lib/quota";
import { getStore } from "@/lib/store";
import { visitFrom } from "@/lib/analytics";

export const runtime = "nodejs";
export const maxDuration = 60;

const PER_PERSON = Number(process.env.COACH_PER_PERSON_PER_DAY ?? 40);
const TOTAL = Number(process.env.COACH_TOTAL_PER_DAY ?? 800);
const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: "answer" | "retry" | "assess";
    day?: number;
    background?: string;
    answer?: string;
    gap?: string;
    nudge?: string;
    retry?: string;
    qa?: { q: string; a: string }[];
    apiKey?: string;
  };
  const bg = BACKGROUNDS.find((b) => b.id === body.background)?.label ?? "a non-tech job";
  const apiKey = clip(body.apiKey, 200).trim() || undefined;
  const answer = clip(body.answer, 6000).trim();
  const day = body.action === "assess" ? null : dayByNumber(Number(body.day));
  if (body.action !== "assess" && !day) return Response.json({ error: "Unknown day." }, { status: 400 });
  if (body.action === "answer" && answer.split(/\s+/).length < 12) return Response.json({ error: "Say a bit more first: at least a few sentences." }, { status: 400 });

  if (process.env.MOCK_AI === "1") return Response.json(mock(body.action, day?.moves ?? []));

  const q = await checkQuota(req, "coach", PER_PERSON, TOTAL, apiKey);
  if (!q.ok) return q.res;
  try {
    let out: unknown;
    if (body.action === "assess") {
      const qa = (body.qa ?? []).slice(0, 4).map((x) => ({ q: clip(x.q, 400), a: clip(x.a, 4000) })).filter((x) => x.a.trim());
      if (!qa.length) return Response.json({ error: "Answer at least one question first." }, { status: 400 });
      out = { assessment: await assessAnswers({ background: bg, qa, apiKey }) };
      await getStore().addVisit(visitFrom(req.headers, "/start", "", "Took the baseline")).catch(() => {});
    } else if (body.action === "retry") {
      out = { retry: await coachRetry({ background: bg, title: day!.title, ask: day!.ask, moves: day!.moves, answer, gap: clip(body.gap, 400), nudge: clip(body.nudge, 400), retry: clip(body.retry, 4000), apiKey }) };
    } else {
      out = { feedback: await coachAnswer({ background: bg, title: day!.title, concept: day!.concept, ask: day!.ask, moves: day!.moves, traps: day!.traps, answer, apiKey }) };
    }
    await q.bump();
    return Response.json(out);
  } catch (e) {
    console.error("coach failed", e);
    if (e instanceof BadKeyError) return Response.json({ error: apiKey ? "That API key didn't work." : "The coach isn't available right now. Try again later.", code: "bad_key" }, { status: 400 });
    if (e instanceof BusyError) return Response.json({ error: "The free AI limit is used up for now. Try again later, or add your own Gemini key.", code: "quota" }, { status: 429 });
    return Response.json({ error: "The AI coach is busy right now. Your answer is kept: wait a few seconds and tap the button again." }, { status: 503 });
  }
}

function mock(action: string | undefined, moves: string[]) {
  if (action === "assess") {
    const a: Assessment = {
      skills: (["Clarify the problem", "Structure", "User focus", "Metrics", "Trade-offs", "Communication"] as const).map((skill, i) => ({ skill, score: [2, 2, 3, 1, 2, 3][i], evidence: "Sample evidence in test mode." })),
      summary: "Test mode: you have good customer instincts but jump to solutions and rarely name a metric.",
      strengths: ["You naturally think about the customer's experience."],
      focus: "Name the user and the goal before any idea.",
    };
    return { assessment: a };
  }
  if (action === "retry") {
    const r: RetryFeedback = { fixed: "partly", feedback: "Test mode: you named a goal this time. Add a number to make it measurable.", modelAnswer: ["Clarify the user.", "Name the problem.", "Set a goal and metric.", "Then suggest options."], lesson: "Goal and metric before ideas." };
    return { retry: r };
  }
  const f: CoachFeedback = {
    moves: moves.map((move, i) => ({ move, met: i === 0 ? "yes" : i === 1 ? "partly" : "no", quote: i < 2 ? "sample words" : "" })),
    score: 2,
    praise: "Test mode: you started from a real customer.",
    gapSkill: "Metrics",
    gap: "You never said how you'd know it worked.",
    nudge: "If this worked perfectly, which number would change, and by how much?",
  };
  return { feedback: f };
}
