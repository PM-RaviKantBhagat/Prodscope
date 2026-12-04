/**
 * Moves a learner's progress between devices. Everything Prodscope keeps in the browser under
 * "prodscope.*" is bundled and saved under a private code. When two devices both have progress,
 * they are merged (best scores, all days, all reviews) instead of one overwriting the other.
 * The user's own Gemini key is never included.
 */
export const SYNC_CODE_KEY = "prodscope.sync.code";
const SYNC_STAMP_KEY = "prodscope.sync.stamp";
const SKIP = new Set([SYNC_CODE_KEY, SYNC_STAMP_KEY]);

type Bundle = Record<string, string>;

export function collect(): Bundle {
  const out: Bundle = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith("prodscope.") && !SKIP.has(k)) out[k] = localStorage.getItem(k) ?? "";
  }
  return out;
}

const parse = (s?: string) => {
  try {
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
};
const maxMap = (a: Record<string, number> = {}, b: Record<string, number> = {}) => {
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = Math.max(o[k] ?? 0, v);
  return o;
};

function mergeLearn(a: any, b: any) {
  if (!a) return b;
  if (!b) return a;
  const tasks: Record<string, string[]> = { ...(a.tasks ?? {}) };
  for (const [d, l] of Object.entries((b.tasks ?? {}) as Record<string, string[]>)) tasks[d] = [...new Set([...(tasks[d] ?? []), ...l])];
  const review = new Map<string, any>();
  for (const r of [...(a.review ?? []), ...(b.review ?? [])]) {
    const cur = review.get(r.id);
    if (!cur || r.step > cur.step || (r.step === cur.step && r.due > cur.due)) review.set(r.id, r);
  }
  const days = maxMap(a.days, b.days);
  return {
    ...a,
    ...b,
    xp: Math.max(a.xp ?? 0, b.xp ?? 0),
    days,
    games: maxMap(a.games, b.games),
    lessons: maxMap(a.lessons, b.lessons),
    done: maxMap(a.done, b.done),
    tasks,
    review: [...review.values()],
    pathStart: [a.pathStart, b.pathStart].filter(Boolean).sort()[0] ?? "",
    background: a.background || b.background || "",
    assess: pickNewest(a.assess, b.assess),
    coach: mergeCoach(a.coach, b.coach),
    cases: mergeCases(a.cases, b.cases),
    reps: mergeReps(a.reps, b.reps),
  };
}

/** A finished case beats an unfinished one; otherwise the newer record wins. Best score is kept. */
function mergeCases(a: Record<string, any> = {}, b: Record<string, any> = {}) {
  const o: Record<string, any> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const c = o[k];
    const best = Math.max(c?.best ?? 0, v?.best ?? 0);
    const pick = !c || (v?.done && !c.done) || (!!v?.done === !!c.done && (v?.at ?? "") > (c?.at ?? "")) ? v : c;
    o[k] = { ...pick, best, done: !!(c?.done || v?.done) };
  }
  return o;
}

function mergeReps(a: any[] = [], b: any[] = []) {
  const m = new Map<string, any>();
  for (const r of [...a, ...b]) m.set(r.id, r);
  return [...m.values()].sort((x, y) => (x.at < y.at ? -1 : 1)).slice(-1500);
}

/** For each key keep the record with the latest "at". */
function pickNewest(a: Record<string, any> = {}, b: Record<string, any> = {}) {
  const o: Record<string, any> = { ...a };
  for (const [k, v] of Object.entries(b)) if (!o[k] || (v?.at ?? "") > (o[k]?.at ?? "")) o[k] = v;
  return o;
}

/** A finished day beats an unfinished one; otherwise the newer record wins. */
function mergeCoach(a: Record<string, any> = {}, b: Record<string, any> = {}) {
  const o: Record<string, any> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const c = o[k];
    if (!c || (v?.done && !c.done) || (!!v?.done === !!c.done && (v?.at ?? "") > (c?.at ?? ""))) o[k] = v;
  }
  return o;
}

function mergeKpi(a: any, b: any) {
  if (!a) return b;
  if (!b) return a;
  const trees: Record<string, any> = { ...(a.trees ?? {}) };
  for (const [k, t] of Object.entries((b.trees ?? {}) as Record<string, any>)) {
    const c = trees[k];
    trees[k] = c ? { stars: Math.max(c.stars, t.stars), xp: Math.max(c.xp, t.xp), mistakes: Math.min(c.mistakes, t.mistakes), plays: Math.max(c.plays, t.plays), at: c.at > t.at ? c.at : t.at } : t;
  }
  const daily = (a.daily?.last ?? "") >= (b.daily?.last ?? "") ? a.daily : b.daily;
  return { ...a, ...b, trees, xp: Math.max(a.xp ?? 0, b.xp ?? 0), daily, introSeen: !!(a.introSeen || b.introSeen) };
}

function mergeLists(a: any, b: any) {
  if (!a) return b;
  if (!b) return a;
  return { saved: [...new Set([...(a.saved ?? []), ...(b.saved ?? [])])], studied: [...new Set([...(a.studied ?? []), ...(b.studied ?? [])])] };
}

/** Combines two bundles. For keys without a merge rule, `local` wins. */
export function merge(local: Bundle, remote: Bundle): Bundle {
  const out: Bundle = { ...remote, ...local };
  const rules: Record<string, (a: any, b: any) => any> = { "prodscope.learn": mergeLearn, "prodscope.kpi.v2": mergeKpi, "prodscope.progress": mergeLists };
  for (const [k, fn] of Object.entries(rules)) {
    const m = fn(parse(local[k]), parse(remote[k]));
    if (m) out[k] = JSON.stringify(m);
  }
  return out;
}

export function apply(b: Bundle) {
  for (const [k, v] of Object.entries(b)) {
    if (k.startsWith("prodscope.") && !SKIP.has(k)) localStorage.setItem(k, v);
  }
  window.dispatchEvent(new Event("prodscope-learn"));
  window.dispatchEvent(new Event("prodscope-progress"));
}

async function api(body: object) {
  const res = await fetch("/api/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Sync failed.");
  return data;
}

export const getCode = () => {
  try {
    return localStorage.getItem(SYNC_CODE_KEY) ?? "";
  } catch {
    return "";
  }
};

export async function createCode(): Promise<string> {
  const { code } = await api({ action: "create", data: JSON.stringify(collect()) });
  localStorage.setItem(SYNC_CODE_KEY, code);
  localStorage.setItem(SYNC_STAMP_KEY, hash(JSON.stringify(collect())));
  return code;
}

/** Pull the progress saved under a code, merge it with this device, and save the result back. */
export async function syncNow(code = getCode()) {
  if (!code) return;
  const remote = await api({ action: "pull", code });
  const merged = merge(collect(), parse(remote.data) ?? {});
  apply(merged);
  localStorage.setItem(SYNC_CODE_KEY, remote.code);
  const data = JSON.stringify(collect());
  await api({ action: "push", code: remote.code, data });
  localStorage.setItem(SYNC_STAMP_KEY, hash(data));
}

/** Save local changes if anything changed since the last sync. */
export async function pushIfChanged() {
  const code = getCode();
  if (!code) return;
  const data = JSON.stringify(collect());
  const h = hash(data);
  if (localStorage.getItem(SYNC_STAMP_KEY) === h) return;
  await syncNow(code);
}

export function forget() {
  localStorage.removeItem(SYNC_CODE_KEY);
  localStorage.removeItem(SYNC_STAMP_KEY);
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return String(h >>> 0);
}
