import { cleanName, cleanPhone, hashPassword, passwordProblem, cookieFrom, readSession, SESSION_COOKIE, sessionCookie } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { isOwnerEmail } from "@/lib/adminAccount";

export const runtime = "nodejs";
const CODE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const norm = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/(.{4})(?=.)/g, "$1-");

async function me(req: Request) {
  const id = readSession(cookieFrom(req.headers.get("cookie"), SESSION_COOKIE));
  return id ? getStore().getUserById(id) : null;
}

/** The signed-in account, or null. */
export async function GET(req: Request) {
  const u = await me(req);
  return Response.json({ user: u ? { name: u.name, email: u.email, phone: u.phone, verified: !!u.verifiedAt, syncCode: u.syncCode, since: u.createdAt, isAdmin: !!u.verifiedAt && isOwnerEmail(u.email), hasPassword: !!u.passwordHash } : null });
}

/** Update name, phone, or the sync code that holds this account's progress. */
export async function PATCH(req: Request) {
  const u = await me(req);
  if (!u) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { name?: string; phone?: string; syncCode?: string; password?: string };
  const patch: { name?: string; phone?: string; syncCode?: string; passwordHash?: string } = {};
  if (body.password !== undefined) {
    const err = passwordProblem(body.password, u.email);
    if (err) return Response.json({ error: err }, { status: 400 });
    patch.passwordHash = await hashPassword(String(body.password));
  }
  if (body.name !== undefined) {
    const n = cleanName(body.name);
    if (!n) return Response.json({ error: "Please enter your name." }, { status: 400 });
    patch.name = n;
  }
  if (body.phone !== undefined) {
    const p = cleanPhone(body.phone);
    if (p === null) return Response.json({ error: "That phone number doesn't look right." }, { status: 400 });
    patch.phone = p;
  }
  if (body.syncCode !== undefined) {
    const c = norm(body.syncCode);
    if (!CODE.test(c)) return Response.json({ error: "Bad sync code." }, { status: 400 });
    patch.syncCode = c;
  }
  await getStore().updateUser(u.id, patch);
  return Response.json({ ok: true });
}

/** Delete the account (name, email, phone) and its saved progress, and sign out. */
export async function DELETE(req: Request) {
  const u = await me(req);
  if (!u) return Response.json({ ok: true });
  const store = getStore();
  if (u.syncCode) await store.deleteSync(u.syncCode).catch(() => {});
  await store.deleteUser(u.id);
  return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "set-cookie": sessionCookie("", 0) } });
}
