import { BadKeyError, BusyError, INTERVIEW_MODES, interviewScore, interviewTurn, type InterviewMode, type InterviewScore, type Turn } from "@/lib/ai";
import { getStore } from "@/lib/store";
import { visitFrom } from "@/lib/analytics";
import { clientId } from "@/lib/limits";

export const runtime = "nodejs";
export const maxDuration = 60;

const PER_PERSON = Number(process.env.INTERVIEW_PER_PERSON_PER_DAY ?? 40);
const TOTAL = Number(process.env.INTERVIEW_TOTAL_PER_DAY ?? 500);
const MAX_TURNS = 16;

const MOCK_SCORE: InterviewScore = {
  overall: 3,
  verdict: "A decent start. You clarified the user but jumped to features before setting a goal.",
  rubric: ["Clarified the problem", "Structure", "User focus", "Metrics", "Trade-offs and priorities", "Communication"].map((skill, i) => ({ skill, score: [3, 3, 4, 2, 2, 4][i], why: "Sample feedback in test mode." })),
  strengths: ["You named a clear user group."],
  fixes: ["State the goal and a success metric before ideas.", "Pick one idea and say what you would give up for it."],
  modelAnswer: ["Clarify the goal and the user.", "List 3 pain points and pick one.", "Brainstorm 3 ideas, prioritise one.", "Define a success metric and a guardrail.", "Name the main trade-off."],
  practiseNext: "Do one product design question where you write the goal and metric before any idea.",
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: "turn" | "score";
    mode?: string;
    slug?: string;
    company?: string;
    background?: string;
    seed?: string;
    transcript?: Turn[];
    caseNotes?: string;
    apiKey?: string;
  };
  const mode = (body.mode && body.mode in INTERVIEW_MODES ? body.mode : "design") as InterviewMode;
  const transcript = (Array.isArray(body.transcript) ? body.transcript : [])
    .slice(-MAX_TURNS * 2)
    .map((t) => ({ role: t.role === "interviewer" ? "interviewer" : "candidate", text: String(t.text ?? "").slice(0, 3000) }) as Turn);
  const background = String(body.background ?? "").slice(0, 200);
  const seed = String(body.seed ?? "").slice(0, 400);
  const caseNotes = String(body.caseNotes ?? "").slice(0, 2000);
  const store = getStore();
  const t = body.slug ? await store.get(body.slug).catch(() => null) : null;
  const company = t?.company ?? String(body.company ?? "").slice(0, 80);

  if (body.action === "score" && transcript.filter((x) => x.role === "candidate").map((x) => x.text).join(" ").length < 40) {
    return Response.json({ error: "Answer at least once before asking for a score." }, { status: 400 });
  }

  if (process.env.MOCK_AI === "1") {
    if (body.action === "score") return Response.json({ score: MOCK_SCORE });
    const n = transcript.filter((x) => x.role === "candidate").length;
    const reply = n === 0 ? `Hi! Let's start. ${seed || `How would you improve ${company || "Swiggy"} for first-time users?`}` : n === 1 ? "Before ideas: who exactly is the user here, and what goal are we trying to move?" : "Good. Which one idea would you build first, and how would you know it worked?";
    return Response.json({ reply, caseNotes: "test mode" });
  }

  const apiKey = (body.apiKey ?? "").trim() || undefined;
  const who = clientId(req.headers);
  if (!apiKey && (await store.getCounter(`interview:${who}`)) >= PER_PERSON) {
    return Response.json({ error: `You've used today's ${PER_PERSON} free interview turns. Add your own free Gemini key to keep going, or come back tomorrow.`, code: "quota" }, { status: 429 });
  }
  if (!apiKey && (await store.getCounter("interview")) >= TOTAL) {
    return Response.json({ error: "Today's free interview turns are used up. Add your own free Gemini key to keep going, or come back tomorrow.", code: "quota" }, { status: 429 });
  }
  try {
    const out =
      body.action === "score"
        ? { score: await interviewScore({ mode, company, background, reference: t?.report, transcript, caseNotes, apiKey }) }
        : await interviewTurn({ mode, company, background, seed, reference: t?.report, transcript, caseNotes, apiKey });
    await Promise.all([store.bumpCounter("interview"), apiKey ? 0 : store.bumpCounter(`interview:${who}`)]).catch(() => 0);
    if (body.action === "score") await store.addVisit(visitFrom(req.headers, "/interview", "", `Mock interview scored: ${mode}`)).catch(() => {});
    return Response.json(out);
  } catch (e) {
    console.error("interview failed", e);
    if (e instanceof BadKeyError) return Response.json({ error: apiKey ? "That API key didn't work." : "The AI isn't available right now. Try again later or use your own Gemini key.", code: "bad_key" }, { status: 400 });
    if (e instanceof BusyError) return Response.json({ error: "The free AI limit is used up for now. Try again later, or add your own Gemini key.", code: "quota" }, { status: 429 });
    return Response.json({ error: "The AI coach is busy right now. Your answer is kept: wait a few seconds and tap the button again." }, { status: 503 });
  }
}
