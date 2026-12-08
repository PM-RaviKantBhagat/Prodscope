import { promises as fs } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import type { FeedbackEntry, StoredTeardown } from "./schema";
import type { Row, Visit, VisitStats } from "./analytics";

export type Stats = {
  views: { today: number; week: number; month: number };
  generations: { today: number; week: number; month: number };
  practice: { today: number; week: number; month: number };
  topViewed: { slug: string; company: string; views: number }[];
  /** Visits that arrived with ?utm_source=...&utm_campaign=..., last 30 days. */
  sources: { source: string; visits: number }[];
  votes: { up: number; down: number };
  recentFeedback: { slug: string; company: string; vote: string | null; comment: string; createdAt: string }[];
  /** Privacy requests, grievances and content reports, newest first. */
  requests: { type: string; text: string; createdAt: string }[];
  recentLive: { slug: string; company: string; domain: string; createdAt: string }[];
  totals: { curated: number; live: number };
};

/** A light row for the gallery, without the full report. */
export type GalleryItem = {
  slug: string;
  company: string;
  domain: string;
  section: string;
  origin: "curated" | "live";
  tagline: string;
  category: string;
  createdAt: string;
  up: number;
};

/**
 * Storage for teardowns, feedback and daily quota counters.
 * Uses Postgres (e.g. Neon free tier) when DATABASE_URL is set, otherwise a local JSON file for development.
 */
export interface Store {
  get(slug: string): Promise<StoredTeardown | null>;
  findRecentByDomain(domain: string, maxAgeDays: number): Promise<StoredTeardown | null>;
  listRecent(limit: number): Promise<StoredTeardown[]>;
  /** One teardown per domain (curated first, then newest), for the category gallery. */
  listGallery(): Promise<GalleryItem[]>;
  save(t: StoredTeardown): Promise<void>;
  addFeedback(f: FeedbackEntry): Promise<void>;
  /** Atomically increments a counter for today and returns the new value. */
  bumpCounter(key: string): Promise<number>;
  getCounter(key: string): Promise<number>;
  /** Usage numbers for the private admin dashboard. */
  stats(): Promise<Stats>;
  /** Records one visit or action for the private dashboard. */
  addVisit(v: Visit): Promise<void>;
  /** Who visits, from where, and which features they use. */
  visitStats(): Promise<VisitStats>;
  /** Learner progress saved under a private sync code, to move it between devices. */
  getSync(code: string): Promise<{ data: string; updatedAt: string } | null>;
  putSync(code: string, data: string): Promise<void>;
  /** Permanently removes saved progress or a proof page (right to erasure). */
  deleteSync(code: string): Promise<void>;
  /** A learning event: a coached rep, a voice transcription, a proof page published. */
  addEvent(e: LearnEvent): Promise<void>;
  /** Learning events from the last N days, oldest first, for the dashboard. */
  listEvents(days: number): Promise<(LearnEvent & { at: string })[]>;
  /** Visitors whose first visit falls within the last N days. */
  newVisitors(days: number): Promise<string[]>;
  /** Accounts: created at sign-up, verified by an emailed link. No passwords are stored. */
  getUserByEmail(email: string): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  createUser(u: Pick<User, "id" | "name" | "email" | "phone"> & Partial<Pick<User, "passwordHash" | "verifiedAt">>): Promise<User>;
  updateUser(id: string, patch: Partial<Pick<User, "name" | "phone" | "verifiedAt" | "lastLoginAt" | "syncCode" | "passwordHash">>): Promise<void>;
  deleteUser(id: string): Promise<void>;
  /** One-time sign-in tokens, stored only as a hash. */
  addToken(t: { hash: string; userId: string; expiresAt: string }): Promise<void>;
  /** Marks the token used and returns its user id, if it exists, is unused and hasn't expired. */
  useToken(hash: string): Promise<string | null>;
  userStats(): Promise<UserStats>;
}

export type User = { id: string; name: string; email: string; phone: string; verifiedAt: string | null; createdAt: string; lastLoginAt: string | null; syncCode: string; passwordHash: string };
export type UserStats = {
  total: number;
  verified: number;
  withPhone: number;
  week: number;
  activeWeek: number;
  recent: { name: string; email: string; phone: string; verified: boolean; createdAt: string; lastLoginAt: string | null }[];
};

export type LearnEvent = { visitor: string; name: "rep" | "voice" | "proof"; item: string; move: string; score: number; attempt: number };

const today = () => new Date().toISOString().slice(0, 10);

function toUser(r: Record<string, unknown>): User {
  const d = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
  return { id: r.id as string, name: r.name as string, email: r.email as string, phone: (r.phone as string) ?? "", verifiedAt: d(r.verified_at), createdAt: d(r.created_at)!, lastLoginAt: d(r.last_login_at), syncCode: (r.sync_code as string) ?? "", passwordHash: (r.password_hash as string) ?? "" };
}

// ---------- Postgres ----------
function pgStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const setup = async () => {
    await sql`CREATE TABLE IF NOT EXISTS teardowns (
      slug text PRIMARY KEY, company text NOT NULL, domain text NOT NULL, url text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), report jsonb NOT NULL, sources jsonb NOT NULL DEFAULT '[]',
      up int NOT NULL DEFAULT 0, down int NOT NULL DEFAULT 0)`;
    await sql`ALTER TABLE teardowns ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE teardowns ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'live'`;
    await sql`CREATE INDEX IF NOT EXISTS teardowns_domain_idx ON teardowns (domain, created_at DESC)`;
    await sql`CREATE TABLE IF NOT EXISTS feedback (
      id bigserial PRIMARY KEY, slug text NOT NULL, vote text, comment text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS counters (key text NOT NULL, day date NOT NULL, n int NOT NULL DEFAULT 0, PRIMARY KEY (key, day))`;
    await sql`CREATE TABLE IF NOT EXISTS visits (
      id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), visitor text NOT NULL,
      country text NOT NULL DEFAULT '', region text NOT NULL DEFAULT '', city text NOT NULL DEFAULT '',
      feature text NOT NULL, path text NOT NULL, source text NOT NULL DEFAULT '', device text NOT NULL DEFAULT '')`;
    await sql`CREATE INDEX IF NOT EXISTS visits_at_idx ON visits (at DESC)`;
    await sql`CREATE TABLE IF NOT EXISTS syncs (code text PRIMARY KEY, data text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS events (
      id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), visitor text NOT NULL, name text NOT NULL,
      item text NOT NULL DEFAULT '', move text NOT NULL DEFAULT '', score int NOT NULL DEFAULT 0, attempt int NOT NULL DEFAULT 1)`;
    await sql`CREATE INDEX IF NOT EXISTS events_at_idx ON events (at DESC)`;
    await sql`CREATE TABLE IF NOT EXISTS users (
      id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, phone text NOT NULL DEFAULT '',
      verified_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), last_login_at timestamptz, sync_code text NOT NULL DEFAULT '')`;
    await sql`CREATE TABLE IF NOT EXISTS login_tokens (
      hash text PRIMARY KEY, user_id text NOT NULL, expires_at timestamptz NOT NULL, used_at timestamptz)`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text NOT NULL DEFAULT ''`;
  };
  // Two cold starts can race on CREATE TABLE (Postgres error 23505 or 42P07). Retry once; reset on failure.
  const init = () =>
    (ready ??= setup()
      .catch(async (e: { code?: string }) => {
        if (e?.code !== "23505" && e?.code !== "42P07") throw e;
        await new Promise((r) => setTimeout(r, 300));
        await setup();
      })
      .catch((e) => {
        ready = null;
        throw e;
      }));
  const row = (r: Record<string, unknown>): StoredTeardown => ({
    slug: r.slug as string,
    company: r.company as string,
    domain: r.domain as string,
    url: r.url as string,
    createdAt: new Date(r.created_at as string).toISOString(),
    report: r.report as StoredTeardown["report"],
    sources: r.sources as string[],
    up: r.up as number,
    down: r.down as number,
    section: (r.section as string) ?? "",
    origin: r.origin === "curated" ? "curated" : "live",
  });
  return {
    async get(slug) {
      await init();
      const r = await sql`SELECT * FROM teardowns WHERE slug = ${slug}`;
      return r[0] ? row(r[0]) : null;
    },
    async findRecentByDomain(domain, days) {
      await init();
      const r = await sql`SELECT * FROM teardowns WHERE domain = ${domain}
        AND (origin = 'curated' OR created_at > now() - make_interval(days => ${days}))
        ORDER BY (origin = 'curated') DESC, created_at DESC LIMIT 1`;
      return r[0] ? row(r[0]) : null;
    },
    async listRecent(limit) {
      await init();
      const r = await sql`SELECT * FROM teardowns ORDER BY created_at DESC LIMIT ${limit}`;
      return r.map(row);
    },
    async listGallery() {
      await init();
      const r = await sql`SELECT DISTINCT ON (domain) slug, company, domain, section, origin, created_at, up,
          report->>'tagline' AS tagline, report->>'category' AS category
        FROM teardowns ORDER BY domain, (origin = 'curated') DESC, created_at DESC`;
      return r.map((x) => ({
        slug: x.slug as string,
        company: x.company as string,
        domain: x.domain as string,
        section: (x.section as string) || "",
        origin: x.origin === "curated" ? ("curated" as const) : ("live" as const),
        tagline: (x.tagline as string) ?? "",
        category: (x.category as string) ?? "",
        createdAt: new Date(x.created_at as string).toISOString(),
        up: x.up as number,
      }));
    },
    async save(t) {
      await init();
      await sql`INSERT INTO teardowns (slug, company, domain, url, created_at, report, sources, section, origin)
        VALUES (${t.slug}, ${t.company}, ${t.domain}, ${t.url}, ${t.createdAt}, ${JSON.stringify(t.report)}, ${JSON.stringify(t.sources)}, ${t.section}, ${t.origin})`;
    },
    async addFeedback(f) {
      await init();
      await sql`INSERT INTO feedback (slug, vote, comment) VALUES (${f.slug}, ${f.vote}, ${f.comment})`;
      if (f.vote === "up") await sql`UPDATE teardowns SET up = up + 1 WHERE slug = ${f.slug}`;
      if (f.vote === "down") await sql`UPDATE teardowns SET down = down + 1 WHERE slug = ${f.slug}`;
    },
    async bumpCounter(key) {
      await init();
      const r = await sql`INSERT INTO counters (key, day, n) VALUES (${key}, ${today()}, 1)
        ON CONFLICT (key, day) DO UPDATE SET n = counters.n + 1 RETURNING n`;
      return r[0].n as number;
    },
    async getCounter(key) {
      await init();
      const r = await sql`SELECT n FROM counters WHERE key = ${key} AND day = ${today()}`;
      return (r[0]?.n as number) ?? 0;
    },
    async getSync(code) {
      await init();
      const r = await sql`SELECT data, updated_at FROM syncs WHERE code = ${code}`;
      return r[0] ? { data: r[0].data as string, updatedAt: new Date(r[0].updated_at as string).toISOString() } : null;
    },
    async putSync(code, data) {
      await init();
      await sql`INSERT INTO syncs (code, data) VALUES (${code}, ${data}) ON CONFLICT (code) DO UPDATE SET data = ${data}, updated_at = now()`;
    },
    async deleteSync(code) {
      await init();
      await sql`DELETE FROM syncs WHERE code = ${code}`;
    },
    async addEvent(e) {
      await init();
      await sql`INSERT INTO events (visitor, name, item, move, score, attempt) VALUES (${e.visitor}, ${e.name}, ${e.item}, ${e.move}, ${e.score}, ${e.attempt})`;
      if (Math.random() < 0.02) await sql`DELETE FROM events WHERE at < now() - interval '365 days'`.catch(() => {});
    },
    async getUserByEmail(email) {
      await init();
      const r = await sql`SELECT * FROM users WHERE email = ${email}`;
      return r[0] ? toUser(r[0]) : null;
    },
    async getUserById(id) {
      await init();
      const r = await sql`SELECT * FROM users WHERE id = ${id}`;
      return r[0] ? toUser(r[0]) : null;
    },
    async createUser(u) {
      await init();
      const r = await sql`INSERT INTO users (id, name, email, phone, password_hash, verified_at)
        VALUES (${u.id}, ${u.name}, ${u.email}, ${u.phone}, ${u.passwordHash ?? ""}, ${u.verifiedAt ?? null}) RETURNING *`;
      return toUser(r[0]);
    },
    async updateUser(id, p) {
      await init();
      if (p.name !== undefined) await sql`UPDATE users SET name = ${p.name} WHERE id = ${id}`;
      if (p.phone !== undefined) await sql`UPDATE users SET phone = ${p.phone} WHERE id = ${id}`;
      if (p.verifiedAt !== undefined) await sql`UPDATE users SET verified_at = ${p.verifiedAt} WHERE id = ${id}`;
      if (p.lastLoginAt !== undefined) await sql`UPDATE users SET last_login_at = ${p.lastLoginAt} WHERE id = ${id}`;
      if (p.syncCode !== undefined) await sql`UPDATE users SET sync_code = ${p.syncCode} WHERE id = ${id}`;
      if (p.passwordHash !== undefined) await sql`UPDATE users SET password_hash = ${p.passwordHash} WHERE id = ${id}`;
    },
    async deleteUser(id) {
      await init();
      await sql`DELETE FROM login_tokens WHERE user_id = ${id}`;
      await sql`DELETE FROM users WHERE id = ${id}`;
    },
    async addToken(t) {
      await init();
      await sql`INSERT INTO login_tokens (hash, user_id, expires_at) VALUES (${t.hash}, ${t.userId}, ${t.expiresAt})`;
      if (Math.random() < 0.05) await sql`DELETE FROM login_tokens WHERE expires_at < now() - interval '7 days'`.catch(() => {});
    },
    async useToken(hash) {
      await init();
      const r = await sql`UPDATE login_tokens SET used_at = now() WHERE hash = ${hash} AND used_at IS NULL AND expires_at > now() RETURNING user_id`;
      return (r[0]?.user_id as string) ?? null;
    },
    async userStats() {
      await init();
      const [t, recent] = await Promise.all([
        sql`SELECT COUNT(*)::int AS total, COUNT(verified_at)::int AS verified, COUNT(*) FILTER (WHERE phone <> '')::int AS phone,
            COUNT(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS week,
            COUNT(*) FILTER (WHERE last_login_at > now() - interval '7 days')::int AS active FROM users`,
        sql`SELECT name, email, phone, verified_at, created_at, last_login_at FROM users ORDER BY created_at DESC LIMIT 100`,
      ]);
      const x = t[0] ?? {};
      return {
        total: Number(x.total ?? 0), verified: Number(x.verified ?? 0), withPhone: Number(x.phone ?? 0), week: Number(x.week ?? 0), activeWeek: Number(x.active ?? 0),
        recent: recent.map((u) => ({ name: u.name as string, email: u.email as string, phone: u.phone as string, verified: !!u.verified_at, createdAt: new Date(u.created_at as string).toISOString(), lastLoginAt: u.last_login_at ? new Date(u.last_login_at as string).toISOString() : null })),
      };
    },
    async listEvents(days) {
      await init();
      const r = await sql`SELECT visitor, name, item, move, score, attempt, at FROM events
        WHERE at > now() - ${`${days} days`}::interval ORDER BY at LIMIT 100000`;
      return r.map((x) => ({ visitor: x.visitor as string, name: x.name as LearnEvent["name"], item: x.item as string, move: x.move as string, score: Number(x.score), attempt: Number(x.attempt), at: new Date(x.at as string).toISOString() }));
    },
    async newVisitors(days) {
      await init();
      const r = await sql`SELECT visitor FROM visits WHERE at > now() - interval '120 days' GROUP BY visitor
        HAVING min(at) > now() - ${`${days} days`}::interval LIMIT 50000`;
      return r.map((x) => x.visitor as string);
    },
    async stats() {
      await init();
      const sums = (rows: Record<string, unknown>[]) => ({
        today: Number(rows[0]?.today ?? 0),
        week: Number(rows[0]?.week ?? 0),
        month: Number(rows[0]?.month ?? 0),
      });
      const window = (key: string) => sql`SELECT
          COALESCE(SUM(n) FILTER (WHERE day = current_date), 0) AS today,
          COALESCE(SUM(n) FILTER (WHERE day > current_date - 7), 0) AS week,
          COALESCE(SUM(n) FILTER (WHERE day > current_date - 30), 0) AS month
        FROM counters WHERE key = ${key}`;
      const [views, gens, practice, top, votes, fb, live, totals, srcs, reqs] = await Promise.all([
        window("views"),
        window("generations"),
        window("practice"),
        sql`SELECT substring(c.key from 6) AS slug, t.company, SUM(c.n)::int AS views
          FROM counters c JOIN teardowns t ON t.slug = substring(c.key from 6)
          WHERE c.key LIKE 'view:%' AND c.day > current_date - 30
          GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 15`,
        sql`SELECT COALESCE(SUM(up), 0)::int AS up, COALESCE(SUM(down), 0)::int AS down FROM teardowns`,
        sql`SELECT f.slug, t.company, f.vote, f.comment, f.created_at FROM feedback f
          LEFT JOIN teardowns t ON t.slug = f.slug WHERE f.slug NOT LIKE 'request:%' ORDER BY f.created_at DESC LIMIT 25`,
        sql`SELECT slug, company, domain, created_at FROM teardowns WHERE origin = 'live' ORDER BY created_at DESC LIMIT 15`,
        sql`SELECT COUNT(*) FILTER (WHERE origin = 'curated')::int AS curated, COUNT(*) FILTER (WHERE origin = 'live')::int AS live FROM teardowns`,
        sql`SELECT substring(key from 5) AS source, SUM(n)::int AS visits FROM counters
          WHERE key LIKE 'src:%' AND day > current_date - 30 GROUP BY 1 ORDER BY 2 DESC LIMIT 20`,
        sql`SELECT slug, comment, created_at FROM feedback WHERE slug LIKE 'request:%' ORDER BY created_at DESC LIMIT 50`,
      ]);
      return {
        views: sums(views),
        generations: sums(gens),
        practice: sums(practice),
        topViewed: top.map((x) => ({ slug: x.slug as string, company: x.company as string, views: x.views as number })),
        sources: srcs.map((x) => ({ source: x.source as string, visits: x.visits as number })),
        votes: { up: votes[0].up as number, down: votes[0].down as number },
        requests: reqs.map((x) => ({ type: String(x.slug).slice(8), text: x.comment as string, createdAt: new Date(x.created_at as string).toISOString() })),
        recentFeedback: fb.map((x) => ({
          slug: x.slug as string,
          company: (x.company as string) ?? x.slug,
          vote: (x.vote as string) ?? null,
          comment: x.comment as string,
          createdAt: new Date(x.created_at as string).toISOString(),
        })),
        recentLive: live.map((x) => ({ slug: x.slug as string, company: x.company as string, domain: x.domain as string, createdAt: new Date(x.created_at as string).toISOString() })),
        totals: { curated: totals[0].curated as number, live: totals[0].live as number },
      };
    },
    async addVisit(v) {
      await init();
      await sql`INSERT INTO visits (visitor, country, region, city, feature, path, source, device)
        VALUES (${v.visitor}, ${v.country}, ${v.region}, ${v.city}, ${v.feature}, ${v.path}, ${v.source}, ${v.device})`;
      // Retention: visit records are kept for 12 months at most. Cleaned up now and then.
      if (Math.random() < 0.02) await sql`DELETE FROM visits WHERE at < now() - interval '365 days'`.catch(() => {});
      if (Math.random() < 0.02) await sql`DELETE FROM counters WHERE day < current_date - 90`.catch(() => {});
    },
    async visitStats() {
      await init();
      // Days are counted in India time, the owner's time zone.
      const rows = (r: Record<string, unknown>[]): Row[] =>
        r.map((x) => ({ name: (x.name as string) || "", visitors: Number(x.visitors), visits: Number(x.visits) }));
      const since = "30 days";
      const byCountry = sql`SELECT country AS name, COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS visits
        FROM visits WHERE at > now() - ${since}::interval GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 30`;
      const byFeature = sql`SELECT feature AS name, COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS visits
        FROM visits WHERE at > now() - ${since}::interval GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 30`;
      const bySource = sql`SELECT source AS name, COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS visits
        FROM visits WHERE at > now() - ${since}::interval GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 30`;
      const byDevice = sql`SELECT device AS name, COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS visits
        FROM visits WHERE at > now() - ${since}::interval GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 30`;
      const retention = sql`WITH v AS (SELECT DISTINCT visitor, (at AT TIME ZONE 'Asia/Kolkata')::date AS d FROM visits WHERE at > now() - interval '100 days'),
          f AS (SELECT visitor, min(d) AS d0 FROM v GROUP BY visitor),
          t AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today)
        SELECT
          COUNT(*) FILTER (WHERE f.d0 BETWEEN t.today - 37 AND t.today - 8)::int AS w1n,
          COUNT(*) FILTER (WHERE f.d0 BETWEEN t.today - 37 AND t.today - 8 AND EXISTS (SELECT 1 FROM v WHERE v.visitor = f.visitor AND v.d BETWEEN f.d0 + 1 AND f.d0 + 7))::int AS w1r,
          COUNT(*) FILTER (WHERE f.d0 BETWEEN t.today - 90 AND t.today - 29)::int AS w4n,
          COUNT(*) FILTER (WHERE f.d0 BETWEEN t.today - 90 AND t.today - 29 AND EXISTS (SELECT 1 FROM v WHERE v.visitor = f.visitor AND v.d BETWEEN f.d0 + 22 AND f.d0 + 28))::int AS w4r
        FROM f, t`.catch((e) => {
        console.error("retention query failed", e);
        return [] as Record<string, unknown>[];
      });
      const [totals, ret, daily, countries, cities, features, sources, devices, rt] = await Promise.all([
        sql`SELECT
            COUNT(DISTINCT visitor) FILTER (WHERE (at AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date)::int AS vt,
            COUNT(DISTINCT visitor) FILTER (WHERE at > now() - interval '7 days')::int AS vw,
            COUNT(DISTINCT visitor)::int AS vm,
            COUNT(*) FILTER (WHERE (at AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date)::int AS ct,
            COUNT(*) FILTER (WHERE at > now() - interval '7 days')::int AS cw,
            COUNT(*)::int AS cm
          FROM visits WHERE at > now() - interval '30 days'`,
        sql`SELECT COUNT(*)::int AS n FROM (SELECT visitor FROM visits WHERE at > now() - interval '30 days'
          GROUP BY visitor HAVING COUNT(DISTINCT (at AT TIME ZONE 'Asia/Kolkata')::date) > 1) x`,
        sql`SELECT to_char((at AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD') AS day, COUNT(DISTINCT visitor)::int AS visitors
          FROM visits WHERE at > now() - interval '30 days' GROUP BY 1 ORDER BY 1`,
        byCountry,
        sql`SELECT concat_ws(', ', NULLIF(city, ''), NULLIF(region, ''), country) AS name,
            COUNT(DISTINCT visitor)::int AS visitors, COUNT(*)::int AS visits
          FROM visits WHERE at > now() - interval '30 days' GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 20`,
        byFeature,
        bySource,
        byDevice,
        retention,
      ]);
      const t = totals[0] ?? {};
      const r0 = rt[0] ?? {};
      return {
        visitors: { today: Number(t.vt ?? 0), week: Number(t.vw ?? 0), month: Number(t.vm ?? 0) },
        visits: { today: Number(t.ct ?? 0), week: Number(t.cw ?? 0), month: Number(t.cm ?? 0) },
        returning: Number(ret[0]?.n ?? 0),
        retention: { w1: { cohort: Number(r0.w1n ?? 0), returned: Number(r0.w1r ?? 0) }, w4: { cohort: Number(r0.w4n ?? 0), returned: Number(r0.w4r ?? 0) } },
        daily: daily.map((x) => ({ day: x.day as string, visitors: Number(x.visitors) })),
        countries: rows(countries),
        cities: rows(cities),
        features: rows(features),
        sources: rows(sources),
        devices: rows(devices),
      };
    },
  };
}

// ---------- Local JSON file (development only) ----------
type FileDb = { teardowns: StoredTeardown[]; feedback: FeedbackEntry[]; counters: Record<string, number>; visits?: (Visit & { at: string })[]; events?: (LearnEvent & { at: string })[]; users?: User[]; tokens?: { hash: string; userId: string; expiresAt: string; usedAt?: string }[]; syncs?: Record<string, { data: string; updatedAt: string }> };
function fileStore(): Store {
  const file = path.join(process.cwd(), ".data", "db.json");
  let lock: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<FileDb> => {
    try {
      return JSON.parse(await fs.readFile(file, "utf8"));
    } catch {
      return { teardowns: [], feedback: [], counters: {} };
    }
  };
  const write = async (db: FileDb) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(db, null, 2));
  };
  const mutate = <T>(fn: (db: FileDb) => T): Promise<T> => {
    const p = lock.then(async () => {
      const db = await read();
      const out = fn(db);
      await write(db);
      return out;
    });
    lock = p.catch(() => undefined);
    return p;
  };
  return {
    async get(slug) {
      return (await read()).teardowns.find((t) => t.slug === slug) ?? null;
    },
    async findRecentByDomain(domain, days) {
      const cutoff = Date.now() - days * 86_400_000;
      return (
        (await read()).teardowns
          .filter((t) => t.domain === domain && (t.origin === "curated" || Date.parse(t.createdAt) > cutoff))
          .sort((a, b) => Number(b.origin === "curated") - Number(a.origin === "curated") || b.createdAt.localeCompare(a.createdAt))[0] ?? null
      );
    },
    async listRecent(limit) {
      return (await read()).teardowns.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },
    async listGallery() {
      const best = new Map<string, StoredTeardown>();
      for (const t of (await read()).teardowns) {
        const cur = best.get(t.domain);
        const better = !cur || (t.origin === "curated" && cur.origin !== "curated") || (t.origin === cur.origin && t.createdAt > cur.createdAt);
        if (better) best.set(t.domain, t);
      }
      return [...best.values()].map((t) => ({
        slug: t.slug, company: t.company, domain: t.domain, section: t.section ?? "", origin: t.origin ?? "live",
        tagline: t.report.tagline, category: t.report.category, createdAt: t.createdAt, up: t.up,
      }));
    },
    save: (t) => mutate((db) => void db.teardowns.push(t)),
    addFeedback: (f) =>
      mutate((db) => {
        db.feedback.push(f);
        const t = db.teardowns.find((x) => x.slug === f.slug);
        if (t && f.vote === "up") t.up++;
        if (t && f.vote === "down") t.down++;
      }),
    bumpCounter: (key) =>
      mutate((db) => {
        const k = `${key}:${today()}`;
        db.counters[k] = (db.counters[k] ?? 0) + 1;
        return db.counters[k];
      }),
    async getCounter(key) {
      return (await read()).counters[`${key}:${today()}`] ?? 0;
    },
    async getSync(code) {
      return (await read()).syncs?.[code] ?? null;
    },
    putSync: (code, data) =>
      mutate((db) => {
        db.syncs = { ...(db.syncs ?? {}), [code]: { data, updatedAt: new Date().toISOString() } };
      }),
    deleteSync: (code) =>
      mutate((db) => {
        if (db.syncs) delete db.syncs[code];
      }),
    addEvent: (e) => mutate((db) => void (db.events ??= []).push({ ...e, at: new Date().toISOString() })),
    async getUserByEmail(email) {
      return (await read()).users?.find((u) => u.email === email) ?? null;
    },
    async getUserById(id) {
      return (await read()).users?.find((u) => u.id === id) ?? null;
    },
    async createUser(u) {
      const user: User = { passwordHash: "", ...u, verifiedAt: u.verifiedAt ?? null, createdAt: new Date().toISOString(), lastLoginAt: null, syncCode: "" };
      await mutate((db) => void (db.users ??= []).push(user));
      return user;
    },
    updateUser: (id, p) =>
      mutate((db) => {
        const u = db.users?.find((x) => x.id === id);
        if (u) Object.assign(u, p);
      }),
    deleteUser: (id) =>
      mutate((db) => {
        db.users = (db.users ?? []).filter((u) => u.id !== id);
        db.tokens = (db.tokens ?? []).filter((t) => t.userId !== id);
      }),
    addToken: (t) => mutate((db) => void (db.tokens ??= []).push(t)),
    async useToken(hash) {
      let id: string | null = null;
      await mutate((db) => {
        const t = db.tokens?.find((x) => x.hash === hash && !x.usedAt && Date.parse(x.expiresAt) > Date.now());
        if (t) {
          t.usedAt = new Date().toISOString();
          id = t.userId;
        }
      });
      return id;
    },
    async userStats() {
      const us = (await read()).users ?? [];
      const wk = (d: string | null) => !!d && Date.now() - Date.parse(d) < 7 * 86_400_000;
      return {
        total: us.length, verified: us.filter((u) => u.verifiedAt).length, withPhone: us.filter((u) => u.phone).length,
        week: us.filter((u) => wk(u.createdAt)).length, activeWeek: us.filter((u) => wk(u.lastLoginAt)).length,
        recent: [...us].reverse().slice(0, 100).map((u) => ({ name: u.name, email: u.email, phone: u.phone, verified: !!u.verifiedAt, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt })),
      };
    },

    async listEvents(days) {
      const db = await read();
      return (db.events ?? []).filter((e) => Date.now() - Date.parse(e.at) < days * 86_400_000);
    },
    async newVisitors(days) {
      const db = await read();
      const first = new Map<string, number>();
      for (const v of db.visits ?? []) first.set(v.visitor, Math.min(first.get(v.visitor) ?? Infinity, Date.parse(v.at)));
      return [...first].filter(([, t]) => Date.now() - t < days * 86_400_000).map(([v]) => v);
    },
    async stats() {
      const db = await read();
      const sum = (key: string, days: number) => {
        let n = 0;
        for (const [k, v] of Object.entries(db.counters)) {
          const day = k.slice(-10);
          if (k.slice(0, -11) === key && Date.now() - Date.parse(day) < days * 86_400_000) n += v;
        }
        return n;
      };
      const win = (key: string) => ({ today: sum(key, 1), week: sum(key, 7), month: sum(key, 30) });
      const top = db.teardowns
        .map((t) => ({ slug: t.slug, company: t.company, views: sum(`view:${t.slug}`, 30) }))
        .filter((x) => x.views > 0)
        .sort((a, b) => b.views - a.views)
        .slice(0, 15);
      return {
        views: win("views"),
        generations: win("generations"),
        practice: win("practice"),
        topViewed: top,
        sources: Object.entries(
          Object.entries(db.counters).reduce<Record<string, number>>((m, [k, v]) => {
            if (k.startsWith("src:")) m[k.slice(4, -11)] = (m[k.slice(4, -11)] ?? 0) + v;
            return m;
          }, {}),
        ).map(([source, visits]) => ({ source, visits })).sort((a, b) => b.visits - a.visits).slice(0, 20),
        votes: { up: db.teardowns.reduce((n, t) => n + t.up, 0), down: db.teardowns.reduce((n, t) => n + t.down, 0) },
        requests: db.feedback.filter((f) => f.slug.startsWith("request:")).slice(-50).reverse().map((f) => ({ type: f.slug.slice(8), text: f.comment, createdAt: f.createdAt })),
        recentFeedback: db.feedback.filter((f) => !f.slug.startsWith("request:")).slice(-25).reverse().map((f) => ({
          slug: f.slug, company: db.teardowns.find((t) => t.slug === f.slug)?.company ?? f.slug, vote: f.vote, comment: f.comment, createdAt: f.createdAt,
        })),
        recentLive: db.teardowns.filter((t) => t.origin !== "curated").slice(-15).reverse().map((t) => ({ slug: t.slug, company: t.company, domain: t.domain, createdAt: t.createdAt })),
        totals: { curated: db.teardowns.filter((t) => t.origin === "curated").length, live: db.teardowns.filter((t) => t.origin !== "curated").length },
      };
    },
    addVisit: (v) => mutate((db) => void (db.visits ??= []).push({ ...v, at: new Date().toISOString() })),
    async visitStats() {
      const db = await read();
      const all = (db.visits ?? []).filter((v) => Date.now() - Date.parse(v.at) < 30 * 86_400_000);
      const ist = (iso: string) => new Date(Date.parse(iso) + 5.5 * 3_600_000).toISOString().slice(0, 10);
      const todayIst = ist(new Date().toISOString());
      const within = (days: number) => all.filter((v) => Date.now() - Date.parse(v.at) < days * 86_400_000);
      const uniq = (vs: { visitor: string }[]) => new Set(vs.map((v) => v.visitor)).size;
      const todays = all.filter((v) => ist(v.at) === todayIst);
      const group = (key: (v: Visit) => string, limit = 30): Row[] => {
        const m = new Map<string, { s: Set<string>; n: number }>();
        for (const v of all) {
          const k = key(v);
          const e = m.get(k) ?? { s: new Set(), n: 0 };
          e.s.add(v.visitor);
          e.n++;
          m.set(k, e);
        }
        return [...m].map(([name, e]) => ({ name, visitors: e.s.size, visits: e.n })).sort((a, b) => b.visitors - a.visitors || b.visits - a.visits).slice(0, limit);
      };
      const days = new Map<string, Set<string>>();
      for (const v of all) (days.get(ist(v.at)) ?? days.set(ist(v.at), new Set()).get(ist(v.at))!).add(v.visitor);
      const daysPer = new Map<string, Set<string>>();
      for (const v of all) (daysPer.get(v.visitor) ?? daysPer.set(v.visitor, new Set()).get(v.visitor)!).add(ist(v.at));
      return {
        visitors: { today: uniq(todays), week: uniq(within(7)), month: uniq(all) },
        visits: { today: todays.length, week: within(7).length, month: all.length },
        returning: [...daysPer.values()].filter((d) => d.size > 1).length,
        retention: (() => {
          const dayN = (d: string) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 86_400_000);
          const now = dayN(todayIst);
          const per = new Map<string, number[]>();
          for (const v of (db.visits ?? [])) (per.get(v.visitor) ?? per.set(v.visitor, []).get(v.visitor)!).push(dayN(ist(v.at)));
          const out = { w1: { cohort: 0, returned: 0 }, w4: { cohort: 0, returned: 0 } };
          for (const ds of per.values()) {
            const d0 = Math.min(...ds);
            const age = now - d0;
            if (age >= 8 && age <= 37) { out.w1.cohort++; if (ds.some((d) => d - d0 >= 1 && d - d0 <= 7)) out.w1.returned++; }
            if (age >= 29 && age <= 90) { out.w4.cohort++; if (ds.some((d) => d - d0 >= 22 && d - d0 <= 28)) out.w4.returned++; }
          }
          return out;
        })(),
        daily: [...days].map(([day, s]) => ({ day, visitors: s.size })).sort((a, b) => a.day.localeCompare(b.day)),
        countries: group((v) => v.country),
        cities: group((v) => [v.city, v.region, v.country].filter(Boolean).join(", "), 20),
        features: group((v) => v.feature),
        sources: group((v) => v.source),
        devices: group((v) => v.device),
      };
    },
  };
}

let store: Store | null = null;
export function getStore(): Store {
  return (store ??= process.env.DATABASE_URL ? pgStore(process.env.DATABASE_URL) : fileStore());
}
