import { ADMIN_COOKIE, isAdmin } from "@/lib/admin";
import { isBot, visitFrom } from "@/lib/analytics";
import { clientId } from "@/lib/limits";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

/** Records one page visit for the private dashboard. Skips bots and the site owner. Never fails loudly. */
export async function POST(req: Request) {
  try {
    const ua = req.headers.get("user-agent") ?? "";
    const cookie = req.headers.get("cookie") ?? "";
    const admin = cookie.split(";").map((c) => c.trim().split("=")).find(([k]) => k === ADMIN_COOKIE)?.[1];
    if (isBot(ua) || isAdmin(admin)) return new Response(null, { status: 204 });
    const body = (await req.json().catch(() => ({}))) as { path?: string; source?: string; feature?: string };
    if (typeof body.path !== "string" || !body.path.startsWith("/") || body.path.startsWith("/admin")) return new Response(null, { status: 204 });
    const feature = ["Voice transcript right", "Voice transcript wrong", "KPI tree finished", "Root-cause case solved", "Startup game finished"].includes(String(body.feature)) ? body.feature : undefined;
    const store = getStore();
    const who = clientId(req.headers);
    if ((await store.getCounter(`track:${who}`)) >= 600) return new Response(null, { status: 204 });
    await store.bumpCounter(`track:${who}`).catch(() => 0);
    await store.addVisit(visitFrom(req.headers, body.path, body.source ?? "", feature));
  } catch {
    // Tracking must never break the site.
  }
  return new Response(null, { status: 204 });
}
