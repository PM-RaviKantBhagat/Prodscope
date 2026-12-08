import { hashToken, makeSession, sessionCookie } from "@/lib/auth";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

/** Turns a one-time link into a session. Called by the verify page (POST), so email scanners that open links don't use it up. */
export async function POST(req: Request) {
  const { t } = (await req.json().catch(() => ({}))) as { t?: string };
  if (!t || t.length > 100) return Response.json({ error: "This link isn't valid." }, { status: 400 });
  const store = getStore();
  const id = await store.useToken(hashToken(t));
  const user = id ? await store.getUserById(id) : null;
  if (!user) return Response.json({ error: "This link has expired or was already used. Ask for a new one." }, { status: 400 });
  const now = new Date().toISOString();
  const isNew = !user.verifiedAt;
  await store.updateUser(user.id, { lastLoginAt: now, ...(isNew ? { verifiedAt: now } : {}) });
  return new Response(JSON.stringify({ ok: true, isNew, name: user.name }), {
    headers: { "content-type": "application/json", "set-cookie": sessionCookie(makeSession(user.id)) },
  });
}
