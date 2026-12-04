import { clientId } from "@/lib/limits";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

const TYPES = ["privacy", "delete", "correct", "report", "grievance", "other"] as const;

/** Privacy requests, grievances and content reports. They land in the private dashboard for the grievance officer. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { type?: string; email?: string; message?: string; page?: string };
  const type = TYPES.includes(body.type as (typeof TYPES)[number]) ? body.type : "other";
  const email = String(body.email ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 3000);
  const page = String(body.page ?? "").trim().slice(0, 300);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Please enter a valid email so we can reply." }, { status: 400 });
  if (message.length < 10) return Response.json({ error: "Please describe your request in a sentence or two." }, { status: 400 });
  const store = getStore();
  const who = clientId(req.headers);
  if ((await store.getCounter(`req:${who}`)) >= 5) return Response.json({ error: "Too many requests today. Please try again tomorrow." }, { status: 429 });
  await store.bumpCounter(`req:${who}`).catch(() => 0);
  const ref = `PS-${Date.now().toString(36).toUpperCase()}`;
  await store.addFeedback({ slug: `request:${type}`, vote: null, comment: `[${ref}] ${email}${page ? ` | page: ${page}` : ""} | ${message}`, createdAt: new Date().toISOString() });
  return Response.json({ ok: true, ref });
}
