import {
  authReady, checkPassword, cleanEmail, cleanName, cleanPhone, hashPassword, LINK_MINUTES, makeSession, newToken, newUserId, passwordProblem, safeNext, sessionCookie,
} from "@/lib/auth";
import { clientId } from "@/lib/limits";
import { mailReady, sendLoginEmail } from "@/lib/mail";
import { getStore, type User } from "@/lib/store";

export const runtime = "nodejs";

/**
 * mode "signup": name, email, password, optional phone → account + confirmation email.
 * mode "password": email + password → signed in (email must be confirmed).
 * mode "login": email → one-time sign-in link (for forgotten passwords).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { mode?: string; name?: string; email?: string; password?: string; phone?: string; consent?: boolean; next?: string };
  const mode = body.mode === "signup" ? "signup" : body.mode === "password" ? "password" : "login";
  if (!authReady()) return Response.json({ error: "Accounts aren't switched on yet. You can still use everything without one." }, { status: 503 });
  const mock = process.env.MOCK_AI === "1";

  const email = cleanEmail(body.email);
  if (!email) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });

  const store = getStore();
  const who = clientId(req.headers);
  const next = safeNext(body.next);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  let devLink = "";

  // ---- password sign-in ----
  if (mode === "password") {
    if ((await store.getCounter(`pw:${email}`)) >= 10 || (await store.getCounter(`pwip:${who}`)) >= 40) {
      return Response.json({ error: "Too many tries. Use “Forgot password?” to get a sign-in link, or try again later." }, { status: 429 });
    }
    const user = await store.getUserByEmail(email);
    const ok = !!user?.passwordHash && (await checkPassword(String(body.password ?? ""), user.passwordHash));
    if (!ok || !user) {
      await store.bumpCounter(`pw:${email}`).catch(() => 0);
      await store.bumpCounter(`pwip:${who}`).catch(() => 0);
      return Response.json({ error: "That email and password don't match. Try again, or use “Forgot password?”." }, { status: 401 });
    }
    if (!user.verifiedAt) {
      const sent = await emailLink(user, false).catch(() => false);
      return Response.json({ error: sent ? "Please confirm your email first. We've sent you a new confirmation link." : "Please confirm your email first, then sign in." }, { status: 403 });
    }
    await store.updateUser(user.id, { lastLoginAt: new Date().toISOString() });
    return new Response(JSON.stringify({ ok: true, signedIn: true, next }), { headers: { "content-type": "application/json", "set-cookie": sessionCookie(makeSession(user.id)) } });
  }

  if (!mailReady() && !mock) return Response.json({ error: "Email isn't switched on yet. Please try again later." }, { status: 503 });

  let name = "";
  let phone: string | null = "";
  let passwordHash = "";
  if (mode === "signup") {
    name = cleanName(body.name) ?? "";
    if (!name) return Response.json({ error: "Please enter your name (at least 2 letters)." }, { status: 400 });
    const pwErr = passwordProblem(body.password, email);
    if (pwErr) return Response.json({ error: pwErr, field: "password" }, { status: 400 });
    phone = cleanPhone(body.phone);
    if (phone === null) return Response.json({ error: "That phone number doesn't look right. Use digits, with your country code if you like, or leave it empty." }, { status: 400 });
    if (body.consent !== true) return Response.json({ error: "Please confirm you're 18+ and agree to the privacy policy and terms." }, { status: 400 });
    passwordHash = await hashPassword(String(body.password));
  }

  if ((await store.getCounter(`auth:${who}`)) >= 10 || (await store.getCounter(`authmail:${email}`)) >= 5) {
    return Response.json({ error: "Too many emails requested. Please try again in a few hours." }, { status: 429 });
  }
  await store.bumpCounter(`auth:${who}`).catch(() => 0);

  let user = await store.getUserByEmail(email);
  const generic = { ok: true, email, message: mode === "signup" ? "Check your inbox to confirm your email." : "If there's an account for this email, a sign-in link is on its way." };
  if (!user && mode === "login") return Response.json(generic);
  if (!user) user = await store.createUser({ id: newUserId(), name, email, phone: phone ?? "", passwordHash });
  else if (mode === "signup" && !user.verifiedAt) {
    // Not confirmed yet: whoever controls the inbox decides. Update details and resend.
    await store.updateUser(user.id, { name, phone: phone ?? "", passwordHash });
  }
  // An already-confirmed account that "signs up" again just gets a sign-in link; its password is never changed this way.

  async function emailLink(u: User, count = true): Promise<boolean> {
    const { token, hash } = newToken();
    await store.addToken({ hash, userId: u.id, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000).toISOString() });
    if (count) await store.bumpCounter(`authmail:${u.email}`).catch(() => 0);
    const link = `${origin}/auth/verify?t=${encodeURIComponent(token)}&next=${encodeURIComponent(next)}`;
    if (!mailReady() && mock) {
      devLink = link;
      return true;
    }
    await sendLoginEmail(u.email, u.name, link, !u.verifiedAt);
    return true;
  }

  try {
    await emailLink(user);
  } catch (e) {
    console.error("login email failed", e);
    return Response.json({ error: "We couldn't send the email just now. Please try again in a minute." }, { status: 502 });
  }
  return Response.json(devLink ? { ...generic, devLink } : generic);
}
