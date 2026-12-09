import { NextResponse, type NextRequest } from "next/server";

/**
 * Members-only content. Guests can open the home page, menus and list pages (a preview);
 * anything with real content needs a signed-in, email-confirmed account.
 * Sessions are only issued after the email is confirmed (or Google confirmed it).
 */
const CONTENT = [/^\/(cases|drills|basics|kpi|rca|build|t|path)\/.+/, /^\/(start|my|proof)(\/|$)/];
const API = [/^\/api\/(train|coach|transcribe)(\/|$)/, /^\/api\/proof$/];

const b64url = (buf: ArrayBuffer) => {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function signedIn(req: NextRequest): Promise<boolean> {
  const key = process.env.SESSION_SECRET;
  const value = req.cookies.get("ps_session")?.value;
  if (!key || key.length < 32 || !value) return false;
  const [id, exp, sig] = value.split(".");
  if (!id || !exp || !sig || !(Number(exp) > Date.now())) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const good = b64url(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${exp}`)));
  if (good.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = API.some((r) => r.test(pathname));
  const isContent = !isApi && CONTENT.some((r) => r.test(pathname));
  if (!isApi && !isContent) return NextResponse.next();
  if (isApi && req.method === "GET") return NextResponse.next();
  if (await signedIn(req)) return NextResponse.next();
  if (isApi) return NextResponse.json({ error: "Please sign in to use this. It's free." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/signup";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/path/:path+", "/cases/:path+", "/drills/:path+", "/basics/:path+", "/kpi/:path+", "/rca/:path+", "/build/:path+", "/t/:path+", "/start", "/my/:path*", "/proof/:path*", "/api/train/:path*", "/api/coach/:path*", "/api/transcribe/:path*", "/api/proof"],
};
