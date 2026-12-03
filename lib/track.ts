import { getStore } from "@/lib/store";

type Params = { utm_source?: string | string[]; utm_campaign?: string | string[] };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";
const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);

/** Counts a visit that came from a tracked link (?utm_source=...&utm_campaign=...). Never blocks or throws. */
export async function trackSource(sp: Params): Promise<void> {
  const source = clean(one(sp.utm_source));
  if (!source) return;
  const campaign = clean(one(sp.utm_campaign));
  await getStore().bumpCounter(`src:${source}${campaign ? `:${campaign}` : ""}`).catch(() => 0);
}
