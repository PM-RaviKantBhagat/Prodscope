import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "ps_session";
export const SESSION_DAYS = 90;
export const LINK_MINUTES = 30;

function secret(): string | null {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32 ? process.env.SESSION_SECRET : null;
}

export const authReady = () => !!secret();

/** A signed session value: user id, expiry, signature. Nothing secret is stored in the browser. */
export function makeSession(userId: string): string {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  const body = `${userId}.${exp}`;
  const sig = createHmac("sha256", secret()!).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readSession(value: string | undefined): string | null {
  const key = secret();
  if (!key || !value) return null;
  const [id, exp, sig] = value.split(".");
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  const good = createHmac("sha256", key).update(`${id}.${exp}`).digest("base64url");
  if (good.length !== sig.length || !timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  return id;
}

export function cookieFrom(header: string | null, name: string): string | undefined {
  return (header ?? "").split(";").map((c) => c.trim()).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
}

export const sessionCookie = (value: string, maxAge = SESSION_DAYS * 86_400) =>
  `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/** A one-time sign-in token. Only its hash is stored. */
export function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}
export const hashToken = (t: string) => createHash("sha256").update(`prodscope-login:${t}`).digest("hex");
export const newUserId = () => randomBytes(12).toString("base64url");

export function cleanEmail(v: unknown): string | null {
  const e = String(v ?? "").trim().toLowerCase().slice(0, 200);
  return /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/.test(e) ? e : null;
}

export function cleanName(v: unknown): string | null {
  const n = String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  return n.length >= 2 ? n : null;
}

/** Optional phone: digits with an optional leading +, 8 to 15 digits. Empty is fine. */
export function cleanPhone(v: unknown): string | null {
  const raw = String(v ?? "").trim();
  if (!raw) return "";
  const p = raw.replace(/[\s()-]/g, "");
  return /^\+?\d{8,15}$/.test(p) ? p : null;
}

/** Only allow redirects within this site. */
export function safeNext(v: unknown): string {
  const n = String(v ?? "");
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/api") ? n.slice(0, 200) : "/train";
}
