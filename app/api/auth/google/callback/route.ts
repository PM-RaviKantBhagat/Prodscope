import { cleanEmail, cleanName, cookieFrom, makeSession, newUserId, sessionCookie } from "@/lib/auth";
import { GOOGLE_COOKIE, googleReady, redirectUri } from "@/lib/google";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

const clearTemp = `${GOOGLE_COOKIE}=; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

function back(origin: string, path: string, extra: string[] = []) {
  const h = new Headers({ location: new URL(path, origin).toString() });
  h.append("set-cookie", clearTemp);
  for (const c of extra) h.append("set-cookie", c);
  return new Response(null, { status: 302, headers: h });
}

/** Google sends the person back here. Check state, swap the code for tokens, read the verified email, sign in or create the account. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!googleReady()) return back(url.origin, "/login?e=google");
  let saved: { state?: string; verifier?: string; next?: string } = {};
  try {
    saved = JSON.parse(decodeURIComponent(cookieFrom(req.headers.get("cookie"), GOOGLE_COOKIE) ?? ""));
  } catch {}
  const code = url.searchParams.get("code");
  if (!code || !saved.state || saved.state !== url.searchParams.get("state") || !saved.verifier) return back(url.origin, "/login?e=google");

  try {
    const tok = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri(url.origin),
        grant_type: "authorization_code",
        code_verifier: saved.verifier,
      }),
    }).then((r) => r.json());
    if (!tok.access_token) throw new Error(`no token: ${tok.error ?? "?"} ${tok.error_description ?? ""}`.trim());
    const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${tok.access_token}` } }).then((r) => r.json());
    const email = cleanEmail(info.email);
    if (!email || info.email_verified !== true) return back(url.origin, "/login?e=google-email");

    const store = getStore();
    const now = new Date().toISOString();
    let user = await store.getUserByEmail(email);
    let isNew = false;
    if (!user) {
      user = await store.createUser({ id: newUserId(), name: cleanName(info.name) ?? email.split("@")[0], email, phone: "", verifiedAt: now });
      isNew = true;
    }
    // Google has confirmed this email, so an unconfirmed account becomes confirmed.
    // If someone else had started an unconfirmed sign-up with this email, their password is wiped.
    await store.updateUser(user.id, { lastLoginAt: now, ...(user.verifiedAt ? {} : { verifiedAt: now, passwordHash: "" }) });
    const dest = `/auth/done?next=${encodeURIComponent(saved.next ?? "/cases")}${isNew ? "&new=1" : ""}`;
    return back(url.origin, dest, [sessionCookie(makeSession(user.id))]);
  } catch (e) {
    console.error("google sign-in failed", e);
    return back(url.origin, "/login?e=google");
  }
}
