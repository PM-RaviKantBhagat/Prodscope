import { BadKeyError, BusyError, coachStep, type StepFeedback } from "@/lib/ai";
import { BACKGROUNDS } from "@/lib/curriculum";
import { caseBySlug } from "@/lib/cases";
import { drillPrompt } from "@/lib/drills";
import { moveById } from "@/lib/moves";
import { checkQuota } from "@/lib/quota";
import { isBot, visitFrom } from "@/lib/analytics";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

const PER_PERSON = Number(process.env.TRAIN_PER_PERSON_PER_DAY ?? 120);
const TOTAL = Number(process.env.TRAIN_TOTAL_PER_DAY ?? 2500);
const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

/** Checks one step of a case, or one drill rep. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: "step" | "drill";
    case?: string;
    step?: string;
    move?: string;
    product?: string;
    seed?: number;
    background?: string;
    answer?: string;
    earlier?: string;
    attempt?: number;
    apiKey?: string;
  };
  const bg = BACKGROUNDS.find((b) => b.id === body.background)?.label ?? "a non-tech job";
  const apiKey = clip(body.apiKey, 200).trim() || undefined;
  const answer = clip(body.answer, 6000).trim();
  const attempt = Math.max(1, Math.min(5, Number(body.attempt) || 1));
  if (answer.split(/\s+/).length < 8) return Response.json({ error: "Say a bit more first: a few sentences." }, { status: 400 });

  let input: Parameters<typeof coachStep>[0];
  let item = "";
  let moveId = "";
  if (body.action === "step") {
    const c = caseBySlug(clip(body.case, 80));
    const step = c?.steps.find((s) => s.id === body.step);
    if (!c || !step) return Response.json({ error: "Unknown case step." }, { status: 400 });
    const move = moveById(step.move)!;
    item = `case:${c.slug}:${step.id}`;
    moveId = move.id;
    input = {
      background: bg,
      context: `Case: ${c.title} (${c.company}, ${c.like}).\nBrief: ${c.brief}\nData:\n${c.data.map((d) => `- ${d}`).join("\n")}`,
      move: `${move.name}: ${move.short}`,
      prompt: step.prompt,
      look: step.look,
      strong: step.strong,
      basics: step.basics,
      earlier: clip(body.earlier, 3000),
      answer,
      attempt,
      apiKey,
    };
  } else if (body.action === "drill") {
    const move = moveById(clip(body.move, 20));
    if (!move) return Response.json({ error: "Unknown drill." }, { status: 400 });
    const t = await getStore().get(clip(body.product, 80)).catch(() => null);
    if (!t) return Response.json({ error: "Unknown product." }, { status: 400 });
    const r = t.report;
    item = `drill:${move.id}:${t.slug}`;
    moveId = move.id;
    input = {
      background: bg,
      context: `Product: ${r.company}. ${r.simpleSummary}\nBusiness model: ${r.businessModel?.summary ?? ""}\nUse what you know about ${r.company}; reward answers that are specific to it.`,
      move: `${move.name}: ${move.short}`,
      prompt: drillPrompt(move.id, r.company, Number(body.seed) || 0),
      look: move.look,
      strong: [],
      basics: move.basics,
      earlier: "",
      answer,
      attempt,
      apiKey,
    };
  } else {
    return Response.json({ error: "Unknown action." }, { status: 400 });
  }

  /** Records the rep for the dashboard: who (a one-way code), what, the score and the attempt. Never blocks the answer. */
  const record = (score: number) => {
    if (isBot(req.headers.get("user-agent") ?? "")) return;
    getStore().addEvent({ visitor: visitFrom(req.headers, "/", "").visitor, name: "rep", item, move: moveId, score, attempt }).catch(() => {});
  };

  if (process.env.MOCK_AI === "1") {
    const feedback = mock(answer, attempt, input.basics);
    record(feedback.score);
    return Response.json({ feedback });
  }

  const q = await checkQuota(req, "train", PER_PERSON, TOTAL, apiKey);
  if (!q.ok) return q.res;
  try {
    const feedback = await coachStep(input);
    if (!input.basics.includes(feedback.basic)) feedback.basic = "none";
    await q.bump();
    record(feedback.score);
    return Response.json({ feedback });
  } catch (e) {
    console.error("train failed", e);
    if (e instanceof BadKeyError) return Response.json({ error: apiKey ? "That API key didn't work." : "The coach isn't available right now. Try again later.", code: "bad_key" }, { status: 400 });
    if (e instanceof BusyError) return Response.json({ error: "The free AI limit is used up for now. Try again later, or add your own Gemini key in Progress.", code: "quota" }, { status: 429 });
    return Response.json({ error: "The AI coach is busy right now. Your answer is kept: wait a few seconds and tap the button again." }, { status: 503 });
  }
}

function mock(answer: string, attempt: number, basics: string[]): StepFeedback {
  const w = answer.split(/\s+/).length;
  const score = Math.min(5, (w > 60 ? 4 : w > 30 ? 3 : 2) + (attempt > 1 ? 1 : 0));
  return {
    score,
    good: "Test mode: you used the numbers from the brief.",
    missing: score >= 5 ? "" : "Test mode: you didn't say how you'd check this with data.",
    nudge: score >= 5 ? "" : "Which number would prove you right or wrong?",
    basic: score <= 3 ? basics[0] ?? "none" : "none",
    model: ["Test mode model point one.", "Test mode model point two.", "Test mode model point three."],
  };
}
