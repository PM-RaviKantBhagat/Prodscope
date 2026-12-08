import { randomBytes } from "node:crypto";
import { visitFrom } from "@/lib/analytics";
import { clientId } from "@/lib/limits";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

import { PROOF_ID as ID, proofKey as key } from "@/lib/proofStore";

/** Publish or update a learner's public proof page. The edit token stays in their browser. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: string; id?: string; token?: string; data?: unknown };
  const store = getStore();
  const who = clientId(req.headers);
  if ((await store.getCounter(`proof:${who}`)) >= 60) return Response.json({ error: "Too many updates today. Try again tomorrow." }, { status: 429 });
  await store.bumpCounter(`proof:${who}`).catch(() => 0);
  if (body.action === "delete") {
    if (!body.id || !ID.test(body.id)) return Response.json({ error: "Unknown page." }, { status: 404 });
    const hit = await store.getSync(key(body.id));
    const cur = hit ? JSON.parse(hit.data) : null;
    if (cur && cur.token !== body.token) return Response.json({ error: "You can only delete your own page." }, { status: 403 });
    await store.deleteSync(key(body.id));
    return Response.json({ ok: true });
  }

  const data = JSON.stringify(body.data ?? null);
  if (data.length < 20 || data.length > 60_000) return Response.json({ error: "Nothing to publish, or too much." }, { status: 400 });

  if (body.id) {
    if (!ID.test(body.id)) return Response.json({ error: "Unknown page." }, { status: 404 });
    const hit = await store.getSync(key(body.id));
    const cur = hit ? JSON.parse(hit.data) : null;
    if (!cur || cur.token !== body.token) return Response.json({ error: "You can only update your own page." }, { status: 403 });
    await store.putSync(key(body.id), JSON.stringify({ token: cur.token, data: body.data }));
    return Response.json({ id: body.id, token: cur.token });
  }
  const id = randomBytes(8).toString("base64").toLowerCase().replace(/[^a-z0-9]/g, "").padEnd(10, "x").slice(0, 10);
  const token = randomBytes(16).toString("hex");
  await store.putSync(key(id), JSON.stringify({ token, data: body.data }));
  await store.addEvent({ visitor: visitFrom(req.headers, "/", "").visitor, name: "proof", item: id, move: "", score: 0, attempt: 1 }).catch(() => {});
  return Response.json({ id, token });
}
