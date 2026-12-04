import { randomInt } from "node:crypto";
import { getStore } from "@/lib/store";
import { clientId } from "@/lib/limits";

export const runtime = "nodejs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I, easy to read out
const CODE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const MAX_BYTES = 400_000;
const PER_PERSON = 400;

const newCode = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")).join("-");
const norm = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/(.{4})(?=.)/g, "$1-");

/** Progress sync between devices. The code is the only key: anyone with it can read and write that progress. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: string; code?: string; data?: string };
  const store = getStore();
  const who = clientId(req.headers);
  if ((await store.getCounter(`sync:${who}`)) >= PER_PERSON) return Response.json({ error: "Too many sync requests today. Try again tomorrow." }, { status: 429 });
  await store.bumpCounter(`sync:${who}`).catch(() => 0);

  if (body.action === "delete") {
    const code = norm(body.code);
    if (!CODE.test(code)) return Response.json({ error: "That code doesn't look right." }, { status: 400 });
    await store.deleteSync(code);
    return Response.json({ ok: true });
  }

  if (body.action === "pull") {
    const code = norm(body.code);
    if (!CODE.test(code)) return Response.json({ error: "That code doesn't look right. It's 12 letters and numbers, like ABCD-EFGH-JKLM." }, { status: 400 });
    const hit = await store.getSync(code);
    if (!hit) return Response.json({ error: "No progress found for that code." }, { status: 404 });
    return Response.json({ code, data: hit.data, updatedAt: hit.updatedAt });
  }

  const data = String(body.data ?? "");
  if (!data || data.length > MAX_BYTES) return Response.json({ error: "Nothing to save, or too much data." }, { status: 400 });
  try {
    JSON.parse(data);
  } catch {
    return Response.json({ error: "Bad data." }, { status: 400 });
  }

  if (body.action === "create") {
    let code = newCode();
    for (let i = 0; i < 3 && (await store.getSync(code)); i++) code = newCode();
    await store.putSync(code, data);
    return Response.json({ code });
  }
  if (body.action === "push") {
    const code = norm(body.code);
    if (!CODE.test(code) || !(await store.getSync(code))) return Response.json({ error: "Unknown sync code." }, { status: 404 });
    await store.putSync(code, data);
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}
