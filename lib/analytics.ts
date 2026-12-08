import { createHash } from "node:crypto";

/** One page visit or action, as stored for the private dashboard. No raw IP is ever stored. */
export type Visit = {
  visitor: string;
  country: string;
  region: string;
  city: string;
  feature: string;
  path: string;
  source: string;
  device: "mobile" | "desktop";
};

export type Row = { name: string; visitors: number; visits: number };

export type VisitStats = {
  visitors: { today: number; week: number; month: number };
  visits: { today: number; week: number; month: number };
  /** Visitors in the last 30 days who also came on an earlier day. */
  returning: number;
  /**
   * Of people whose first visit was long enough ago, how many came back:
   * w1 = any visit on days 1-7 after their first day; w4 = any visit on days 22-28.
   */
  retention: { w1: { cohort: number; returned: number }; w4: { cohort: number; returned: number } };
  daily: { day: string; visitors: number }[];
  countries: Row[];
  cities: Row[];
  features: Row[];
  sources: Row[];
  devices: Row[];
};

export const FEATURES: [RegExp, string][] = [
  [/^\/$/, "Home"],
  [/^\/start/, "Onboarding"],
  [/^\/train/, "Training hub"],
  [/^\/cases\/.+/, "Solve a case"],
  [/^\/cases/, "Case list"],
  [/^\/drills\/.+/, "Drill a move"],
  [/^\/drills/, "Drill list"],
  [/^\/basics/, "Basics"],
  [/^\/proof/, "Proof builder"],
  [/^\/p\//, "Public proof page"],
  [/^\/graduate/, "Final assessment"],
  [/^\/library/, "Library"],
  [/^\/(privacy|terms|contact)/, "Legal and contact"],
  [/^\/today/, "Daily workout"],
  [/^\/path/, "30-day path"],
  [/^\/kpi/, "KPI tree game"],
  [/^\/rca/, "Metric-drop game"],
  [/^\/interview/, "Mock interview"],
  [/^\/share/, "Shared result"],
  [/^\/t\//, "Read a teardown"],
  [/^\/compare/, "Compare"],
  [/^\/play\/.+/, "Play a product game"],
  [/^\/play/, "Play hub"],
  [/^\/build/, "Build a startup"],
  [/^\/learn/, "Lessons"],
  [/^\/practice/, "Practice"],
  [/^\/cards/, "Flashcards"],
  [/^\/videos/, "Videos"],
  [/^\/my/, "My progress"],
];

export function featureFor(path: string): string {
  return FEATURES.find(([re]) => re.test(path))?.[1] ?? "Other";
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;

export function isBot(ua: string): boolean {
  return !ua || BOT.test(ua);
}

const clean = (v: string, n = 60) => v.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, n);

function decode(v: string | null): string {
  if (!v) return "";
  try {
    return decodeURIComponent(v).slice(0, 80);
  } catch {
    return v.slice(0, 80);
  }
}

/** Builds a visit from the request. Location comes from Vercel's own geo headers; the visitor id is a salted hash. */
export function visitFrom(headers: Headers, path: string, source: string, feature?: string): Visit {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
  const ua = headers.get("user-agent") ?? "";
  const visitor = createHash("sha256").update(`${process.env.IP_SALT ?? "prodscope"}:visitor:${ip}:${ua}`).digest("hex").slice(0, 20);
  const safePath = path.split("?")[0].slice(0, 200) || "/";
  return {
    visitor,
    country: (headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2) || "??",
    region: decode(headers.get("x-vercel-ip-country-region")),
    city: decode(headers.get("x-vercel-ip-city")),
    feature: feature ?? featureFor(safePath),
    path: safePath,
    source: clean(source),
    device: /mobile|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop",
  };
}

/** Country code to a readable name, for the dashboard. */
export function countryName(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function flag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
