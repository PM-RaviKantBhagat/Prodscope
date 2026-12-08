import { createHash, randomBytes } from "node:crypto";
import { authReady, safeNext } from "@/lib/auth";
import { GOOGLE_COOKIE, googleReady, redirectUri } from "@/lib/google";

export const runtime = "nodejs";

/** Sends the person to Google's sign-in screen. State and a PKCE verifier are kept in a short-lived, HttpOnly cookie. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!googleReady() || !authReady()) return Response.redirect(new URL("/login?e=google", url.origin), 302);
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const next = safeNext(url.searchParams.get("next"));
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri(url.origin),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  const cookie = `${GOOGLE_COOKIE}=${encodeURIComponent(JSON.stringify({ state, verifier, next }))}; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;
  return new Response(null, { status: 302, headers: { location: auth.toString(), "set-cookie": cookie } });
}
