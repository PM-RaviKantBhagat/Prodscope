// Turns the 200 curated teardowns into "Build the KPI tree" games (lib/kpi/trees.json).
// The game is meant to be hard: every round mixes the real metrics with decoys that look right
// (other products' metrics from the same category, this product's own guardrails, classic traps),
// and every decoy carries its own "why not" and a hint. Runs before every build. Deterministic.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seed = JSON.parse(readFileSync(path.join(root, "lib", "seed.json"), "utf8"));
const byDomain = new Map(seed.map((p) => [p.domain, p]));
const slugify = (s) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

// Same slug rules as scripts/build-games.mjs and scripts/load-curated.mjs.
const dir = path.join(root, "curated");
const products = [];
const used = new Set();
for (const f of readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith("batch-")).sort()) {
  let doc;
  try {
    doc = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
  } catch {
    continue;
  }
  const key = doc.domain || f.replace(/\.json$/, "");
  const p = byDomain.get(key);
  if (!p || !doc.report?.northStar || !doc.report?.kpiTree?.length) continue;
  let slug = slugify(p.company);
  if (used.has(slug)) slug = slugify(`${p.company} ${key}`);
  used.add(slug);
  products.push({ slug, company: p.company, section: p.section, rank: p.rank, r: doc.report });
}

function rng(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const shuffle = (arr, rand) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function short(s, max = 170) {
  if (!s) return "";
  let t = String(s).replace(/\s+/g, " ").trim();
  const dot = t.search(/[.!?](\s|$)/);
  if (dot > 30 && dot < max) t = t.slice(0, dot + 1);
  if (t.length > max) t = t.slice(0, t.lastIndexOf(" ", max - 1)).replace(/[,;:(\-]+$/, "") + "...";
  return t;
}
/** Longer text cut on a word boundary, without stopping at the first sentence. */
function clip(s, max) {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const dot = cut.lastIndexOf(". ");
  return dot > max * 0.5 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "...";
}
/** Card titles stay short; a long metric name is cut at the first comma or bracket. */
function title(s) {
  const t = String(s).replace(/\s+/g, " ").trim();
  const cut = t.search(/[,(]/);
  return cut > 12 ? t.slice(0, cut).trim() : t;
}
const SYN = { users: "user", customers: "user", customer: "user", members: "user", member: "user", buyers: "user", buyer: "user", shoppers: "user", riders: "user", orders: "order", deliveries: "order", delivered: "order", bookings: "order", trips: "order", rides: "order" };
const canon = (s) => norm(s).split(" ").map((w) => SYN[w] ?? w).join(" ");
function tooClose(a, b) {
  const x = canon(a), y = canon(b);
  if (!x || !y) return true;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const wa = new Set(x.split(" ").filter((w) => w.length > 3));
  const wb = y.split(" ").filter((w) => w.length > 3);
  if (!wb.length || !wa.size) return false;
  const shared = wb.filter((w) => wa.has(w)).length;
  return shared / Math.min(wa.size, wb.length) >= 0.5;
}
/** Metrics almost every product could have. As decoys they would be unfair, so they are skipped. */
const GENERIC = /\b(active users?|retention|conversion|churn|frequency|nps|net promoter|rating|engagement|sign ?ups?|new users?|repeat|daily active|monthly active|weekly active)\b/;

// Classic traps, with the lesson each one teaches.
const NSM_TRAPS = [
  { text: "Total revenue", type: "money", why: "Revenue is a result, not the value users get. It can rise while users get less, for example after a price hike, so it makes a poor north star." },
  { text: "App downloads", type: "vanity", why: "Downloads count people who arrived, not people who got value. Many of them never come back." },
  { text: "Registered accounts", type: "vanity", why: "This number only ever goes up, even when nobody uses the product. A north star has to be able to fall." },
  { text: "Page views per month", type: "vanity", why: "Views show activity, not value. A confusing product can create more page views, not fewer." },
  { text: "Gross profit margin", type: "money", why: "Margin is about the company's health. It says nothing about whether users got what they came for." },
  { text: "Features shipped per quarter", type: "output", why: "This measures the team's output, not the user's outcome. Shipping more does not mean users get more." },
  { text: "Social media followers", type: "vanity", why: "Followers show awareness. They can grow while the product itself loses users." },
  { text: "Marketing spend", type: "money", why: "Spend is a cost the company chooses. It can buy growth for a while, but it is not value delivered." },
];
const DRIVER_TRAPS = [
  { text: "Marketing spend", type: "money", why: "Spending is an input cost, not a driver. It can buy users for a while, but the tree should show what makes users get value." },
  { text: "Features shipped per quarter", type: "output", why: "Team output is not a driver. Users don't get value from the number of features, only from the ones they use." },
  { text: "Total revenue", type: "money", why: "Revenue sits above or beside the north star as a result. It is not a lever under it." },
  { text: "Press and social mentions", type: "vanity", why: "Mentions are awareness. They don't move the north star unless they turn into real usage, which other branches already measure." },
  { text: "Employee headcount", type: "output", why: "Hiring is a company decision, not a metric that shows users getting value." },
  { text: "Registered accounts", type: "vanity", why: "A running total of sign-ups never falls, so it can't tell the team whether things are getting better." },
];
const HINTS = {
  other: "Close, but whose tree is this from? Think about what one {company} user gets.",
  vanity: "Could this number go up while users get nothing at all?",
  money: "Money follows value. What has to happen for a user first?",
  output: "Is this something users feel, or something the team does?",
  guardrail: "Good metric, wrong job. Does it push the north star up, or stop it from breaking?",
  sibling: "Right tree, wrong branch. Which driver does this move most directly?",
};
const hint = (type, company) => HINTS[type].replace("{company}", company);

const bySection = new Map();
for (const p of products) bySection.set(p.section, [...(bySection.get(p.section) ?? []), p]);

/** Brand words that would give a decoy away, e.g. "Swiggy One attach rate" in Zepto's game. */
const BRANDS = new Map(products.map((p) => [p.slug, new Set(p.company.split(/[\s()/.,-]+/).map(norm).filter((w) => w.length > 2 && !["the", "and", "app", "one", "pay", "money", "bank"].includes(w)))]));
const ALL_BRANDS = new Set([...BRANDS.values()].flatMap((s) => [...s]));
const OK_CAPS = new Set(["AI", "GMV", "UPI", "API", "APIs", "EBITDA", "KYC", "SKU", "SKUs", "EMI", "ARPU", "US", "UK", "India", "Indian"]);
/** Another product's own terms (BB Now, Surprise Bags, CFC) also give a decoy away: skip capitalised words after the first. */
const properNoun = (t) => String(t).split(/\s+/).slice(1).some((w) => /^[A-Z]/.test(w) && !OK_CAPS.has(w.replace(/[^A-Za-z]/g, "")));
const named = (t) => norm(t).split(" ").some((w) => ALL_BRANDS.has(w)) || properNoun(t);

const out = {};
for (const p of products) {
  const rand = rng(p.slug + ":kpi");
  const r = p.r;
  const nsm = r.northStar.metric;
  const own = [nsm, ...r.kpiTree.flatMap((b) => [b.metric, ...b.children.map((c) => c.metric)])];
  const clash = (t) => own.some((o) => tooClose(o, t));
  const rivals = shuffle((bySection.get(p.section) ?? []).filter((x) => x.slug !== p.slug), rand);
  const fallback = shuffle(products.filter((x) => x.section !== p.section), rand);
  const others = [...rivals, ...fallback];
  const usedText = new Set(own.map(norm));
  const take = (t) => {
    const k = norm(t);
    if (usedText.has(k) || clash(t) || named(t)) return false;
    usedText.add(k);
    return true;
  };

  // Round 1: pick the north star.
  const nsmDecoys = [];
  for (const o of others) {
    if (nsmDecoys.length >= 3) break;
    const t = title(o.r.northStar.metric);
    if (t.length > 72 || !take(t)) continue;
    nsmDecoys.push({ text: t, type: "other", why: `That is ${o.company}'s north star. It counts value for ${o.company}'s users, not ${p.company}'s.`, hint: hint("other", p.company) });
  }
  for (const t of shuffle(NSM_TRAPS, rand)) {
    if (nsmDecoys.length >= 6) break;
    if (!take(t.text)) continue;
    nsmDecoys.push({ text: t.text, type: t.type, why: t.why, hint: hint(t.type, p.company) });
  }

  // Round 2: pick the drivers.
  const driverDecoys = [];
  for (const g of shuffle(r.guardrailMetrics ?? [], rand).slice(0, 2)) {
    const t = title(g);
    if (!take(t)) continue;
    driverDecoys.push({ text: t, type: "guardrail", why: `This is one of ${p.company}'s guardrails: it must not get worse while the team grows the north star. It protects the product, but pushing it up does not grow "${title(nsm)}".`, hint: hint("guardrail", p.company) });
  }
  let otherCount = 0;
  for (const o of others) {
    if (otherCount >= 3) break;
    for (const b of shuffle(o.r.kpiTree, rand)) {
      const t = title(b.metric);
      if (GENERIC.test(norm(t)) || !take(t)) continue;
      driverDecoys.push({ text: t, type: "other", why: `This drives ${o.company}'s north star ("${title(o.r.northStar.metric)}"), not ${p.company}'s.`, hint: hint("other", p.company) });
      otherCount++;
      break;
    }
  }
  for (const t of shuffle(DRIVER_TRAPS, rand)) {
    if (driverDecoys.length >= 7) break;
    if (!take(t.text)) continue;
    driverDecoys.push({ text: t.text, type: t.type, why: t.why, hint: hint(t.type, p.company) });
  }

  // Round 3: leaves from other products, mixed in with the siblings from other branches at play time.
  const leafDecoys = [];
  for (const o of others) {
    if (leafDecoys.length >= 4) break;
    const leaves = shuffle(o.r.kpiTree.flatMap((b) => b.children.map((c) => ({ c, b }))), rand);
    for (const { c, b } of leaves) {
      const t = title(c.metric);
      if (GENERIC.test(norm(t)) || !take(t)) continue;
      leafDecoys.push({ text: t, type: "other", why: `This sits under "${title(b.metric)}" in ${o.company}'s tree. ${p.company}'s team would not track it this way.`, hint: hint("other", p.company) });
      break;
    }
  }
  const guardLeaf = (r.guardrailMetrics ?? []).map(title).find((t) => !driverDecoys.some((d) => d.text === t) && !usedText.has(norm(t)));
  if (guardLeaf) {
    usedText.add(norm(guardLeaf));
    leafDecoys.push({ text: guardLeaf, type: "guardrail", why: `This is a guardrail for ${p.company}. It should stay healthy, but it is not an input that grows any branch.`, hint: hint("guardrail", p.company) });
  }

  out[p.slug] = {
    slug: p.slug,
    company: p.company,
    section: p.section,
    rank: p.rank,
    oneLiner: short(r.oneLiner ?? r.tagline ?? "", 140),
    nsm: { text: title(nsm), full: nsm, why: clip(r.northStar.why.replace(/^A north star metric is the one number that shows users get value\.\s*/i, ""), 300) },
    drivers: r.kpiTree.map((b) => ({
      text: title(b.metric),
      why: clip(b.description, 220),
      children: b.children.map((c) => ({ text: title(c.metric), why: clip(c.description, 220) })),
    })),
    guardrails: (r.guardrailMetrics ?? []).map(title),
    brief: {
      what: clip(r.simpleSummary || r.overview?.whatItDoes || r.tagline, 420),
      problems: [...(r.painPoints ?? [])]
        .sort((a, b) => ["high", "medium", "low"].indexOf(a.severity) - ["high", "medium", "low"].indexOf(b.severity))
        .slice(0, 2)
        .map((x) => ({ pain: clip(x.pain, 140), fix: clip(x.howSolved, 180) })),
      money: clip(r.businessModel?.summary, 300),
      streams: (r.businessModel?.revenueStreams ?? []).slice(0, 4).map((x) => clip(x.stream, 50)),
      users: (r.personas ?? []).slice(0, 3).map((x) => clip(x.name, 60)),
      numbers: (r.keyNumbers ?? []).slice(0, 3).map((x) => ({ label: clip(x.label, 50), value: clip(x.value, 70) })),
    },
    nsmDecoys,
    driverDecoys,
    leafDecoys,
    siblingHint: HINTS.sibling,
  };
}

mkdirSync(path.join(root, "lib", "kpi"), { recursive: true });
writeFileSync(path.join(root, "lib", "kpi", "trees.json"), JSON.stringify(out));
console.log(`KPI trees: ${Object.keys(out).length}`);
