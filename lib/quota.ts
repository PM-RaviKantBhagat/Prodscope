import { getStore } from "./store";
import { clientId } from "./limits";

/**
 * Free daily AI limits, per person and in total, so one busy day can't use up the free Gemini quota.
 * People who add their own Gemini key skip these limits.
 */
export async function checkQuota(req: Request, bucket: string, perPerson: number, total: number, ownKey?: string) {
  if (ownKey) return { ok: true as const, bump: async () => {} };
  const store = getStore();
  const who = clientId(req.headers);
  const [mine, all] = await Promise.all([store.getCounter(`${bucket}:${who}`), store.getCounter(bucket)]);
  if (mine >= perPerson || all >= total) {
    return {
      ok: false as const,
      res: Response.json({ error: "Today's free AI checks are used up. Add your own free Gemini key in Progress, or come back tomorrow.", code: "quota" }, { status: 429 }),
    };
  }
  return { ok: true as const, bump: async () => void (await Promise.all([store.bumpCounter(bucket), store.bumpCounter(`${bucket}:${who}`)]).catch(() => 0)) };
}
