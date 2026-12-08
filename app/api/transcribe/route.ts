import { BadKeyError, BusyError, transcribeAudio } from "@/lib/ai";
import { visitFrom } from "@/lib/analytics";
import { checkQuota } from "@/lib/quota";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

const PER_PERSON = Number(process.env.TRANSCRIBE_PER_PERSON_PER_DAY ?? 80);
const TOTAL = Number(process.env.TRANSCRIBE_TOTAL_PER_DAY ?? 1200);
const MAX_BASE64 = 4_000_000; // about 2 minutes of 16 kHz mono speech; Vercel caps request bodies near 4.5 MB

/** Turns a short recorded answer into accurate text. The browser's live text is the fallback if this fails. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { audio?: string; mime?: string; context?: string; language?: string; apiKey?: string };
  const audio = String(body.audio ?? "");
  if (!audio || audio.length > MAX_BASE64) return Response.json({ error: "Recording missing or too long." }, { status: 400 });
  const mime = ["audio/wav", "audio/mp3", "audio/mpeg", "audio/ogg", "audio/webm", "audio/mp4", "audio/aac"].includes(String(body.mime)) ? String(body.mime) : "audio/wav";
  if (process.env.MOCK_AI === "1") return Response.json({ text: "" });
  const apiKey = String(body.apiKey ?? "").trim().slice(0, 200) || undefined;
  const q = await checkQuota(req, "transcribe", PER_PERSON, TOTAL, apiKey);
  if (!q.ok) return q.res;
  try {
    const text = await transcribeAudio({ base64: audio, mime, context: String(body.context ?? ""), language: String(body.language ?? "en-IN"), apiKey });
    await q.bump();
    getStore().addEvent({ visitor: visitFrom(req.headers, "/", "").visitor, name: "voice", item: "", move: "", score: 0, attempt: 1 }).catch(() => {});
    return Response.json({ text });
  } catch (e) {
    console.error("transcribe failed", e);
    const code = e instanceof BusyError ? "quota" : e instanceof BadKeyError ? "bad_key" : "error";
    return Response.json({ error: "Couldn't clean up the transcript. Your live text is kept.", code }, { status: e instanceof BusyError ? 429 : 500 });
  }
}
