import { authReady, cleanEmail, cleanName, cleanPhone, LINK_MINUTES, newToken, newUserId, safeNext } from "@/lib/auth";
import { clientId } from "@/lib/limits";
import { mailReady, sendLoginEmail } from "@/lib/mail";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

/** Sign up or sign in: emails a one-time link. The same answer is given whether or not an account exists. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { mode?: string; name?: string; email?: string; phone?: string; consent?: boolean; next?: string };
  const signup = body.mode === "signup";
  if (!authReady()) return Response.json({ error: "Accounts aren't switched on yet. You can still use everything without one." }, { status: 503 });
  const mock = process.env.MOCK_AI === "1";
  if (!mailReady() && !mock) return Response.json({ error: "Email sign-in isn't switched on yet. Please try again later." }, { status: 503 });

  const email = cleanEmail(body.email);
  if (!email) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  const name = signup ? cleanName(body.name) : "";
  if (signup && !name) return Response.json({ error: "Please enter your name (at least 2 letters)." }, { status: 400 });
  const phone = signup ? cleanPhone(body.phone) : "";
  if (signup && phone === null) return Response.json({ error: "That phone number doesn't look right. Use digits, with your country code if you like, or leave it empty." }, { status: 400 });
  if (signup && body.consent !== true) return Response.json({ error: "Please confirm you're 18+ and agree to the privacy policy and terms." }, { status: 400 });

  const store = getStore();
  const who = clientId(req.headers);
  if ((await store.getCounter(`auth:${who}`)) >= 10 || (await store.getCounter(`authmail:${email}`)) >= 5) {
    return Response.json({ error: "Too many emails requested. Please try again in a few hours." }, { status: 429 });
  }
  await store.bumpCounter(`auth:${who}`).catch(() => 0);

  let user = await store.getUserByEmail(email);
  const generic = { ok: true, email, message: signup ? "Check your inbox to confirm your email." : "If there's an account for this email, a sign-in link is on its way." };
  if (!user && !signup) return Response.json(generic);
  if (!user) user = await store.createUser({ id: newUserId(), name: name!, email, phone: phone ?? "" });
  else if (signup && !user.verifiedAt) await store.updateUser(user.id, { name: name!, phone: phone ?? "" });

  const { token, hash } = newToken();
  await store.addToken({ hash, userId: user.id, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000).toISOString() });
  await store.bumpCounter(`authmail:${email}`).catch(() => 0);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const link = `${origin}/auth/verify?t=${encodeURIComponent(token)}&next=${encodeURIComponent(safeNext(body.next))}`;

  if (!mailReady() && mock) return Response.json({ ...generic, devLink: link });
  try {
    await sendLoginEmail(email, user.name, link, !user.verifiedAt);
  } catch (e) {
    console.error("login email failed", e);
    return Response.json({ error: "We couldn't send the email just now. Please try again in a minute." }, { status: 502 });
  }
  return Response.json(generic);
}
