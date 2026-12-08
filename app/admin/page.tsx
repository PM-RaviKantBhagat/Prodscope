import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminToken, isAdmin } from "@/lib/admin";
import { getStore } from "@/lib/store";
import { ownerSignedIn } from "@/lib/adminAccount";
import { countryName, flag, type Row } from "@/lib/analytics";
import { learningStats } from "@/lib/learningStats";
import LearningPanel from "@/components/LearningPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard | Prodscope", robots: { index: false } };

const ERRORS: Record<string, string> = {
  wrong: "That password is not right.",
  locked: "Too many wrong tries today. Try again tomorrow.",
  unset: "The admin password is not set up yet.",
};

function Stat({ label, w }: { label: string; w: { today: number; week: number; month: number } }) {
  return (
    <div className="stat card">
      <div className="stat-l">{label}</div>
      <div className="stat-v">{w.today}</div>
      <div className="hint">today · {w.week} in 7 days · {w.month} in 30 days</div>
    </div>
  );
}


function RowsTable({ rows, label, render, empty }: { rows: Row[]; label: string; render?: (name: string) => React.ReactNode; empty: string }) {
  if (rows.length === 0) return <p className="hint">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.visitors), 1);
  return (
    <table>
      <thead><tr><th>{label}</th><th className="num">People</th><th className="num">Visits</th><th style={{ width: "30%" }}></th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <td>{render ? render(r.name) : r.name || "Unknown"}</td>
            <td className="num">{r.visitors}</td>
            <td className="num hint">{r.visits}</td>
            <td><div className="bar" style={{ width: `${(r.visitors / max) * 100}%` }} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Daily({ days }: { days: { day: string; visitors: number }[] }) {
  // Fill the last 30 days, oldest first, in India time.
  const byDay = new Map(days.map((d) => [d.day, d.visitors]));
  const list = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() + 5.5 * 3_600_000 - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day: d, visitors: byDay.get(d) ?? 0 };
  });
  const max = Math.max(...list.map((d) => d.visitors), 1);
  const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <>
      <div className="daily">
        {list.map((d) => <div key={d.day} title={`${label(d.day)}: ${d.visitors} people`} style={{ height: `${(d.visitors / max) * 100}%` }} />)}
      </div>
      <div className="daily-labels"><span>{label(list[0].day)}</span><span>Today</span></div>
    </>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const owner = await ownerSignedIn();
  if (!owner && !adminToken()) {
    return (
      <article className="page">
        <h1>Dashboard</h1>
        <p className="lede">The dashboard needs an admin password. Add an environment variable named <code>ADMIN_PASSWORD</code> in the Vercel project settings, then redeploy.</p>
      </article>
    );
  }
  const jar = await cookies();
  if (!owner && !isAdmin(jar.get(ADMIN_COOKIE)?.value)) {
    return (
      <article className="page narrow">
        <h1>Dashboard</h1>
        <p className="lede">This page is private. <a href="/login?next=/admin">Sign in with the owner&rsquo;s account</a>, or enter the admin password.</p>
        <form method="post" action="/api/admin/login" className="admin-login">
          <input type="password" name="password" placeholder="Admin password" autoComplete="current-password" required />
          <button className="btn" type="submit">Open dashboard</button>
        </form>
        {e && ERRORS[e] && <p className="error">{ERRORS[e]}</p>}
      </article>
    );
  }

  const store = getStore();
  const [s, v, events, fresh] = await Promise.all([
    store.stats(),
    store.visitStats(),
    store.listEvents(90).catch(() => []),
    store.newVisitors(30).catch(() => []),
  ]);
  const u = await store.userStats().catch(() => null);
  const l = learningStats(events, fresh);
  return (
    <article className="page wide">
      <div className="admin-head">
        <div>
          <div className="eyebrow">Private</div>
          <h1>Product dashboard</h1>
        </div>
        <form method="post" action="/api/admin/logout"><button className="act" type="submit">Log out</button></form>
      </div>
      <nav className="lp-nav" aria-label="Dashboard sections">
        <a href="#success">Success</a><a href="#accounts">Accounts</a><a href="#cases">Cases</a><a href="#skills">Thinking moves</a><a href="#traffic">Traffic</a><a href="#features">Features</a><a href="#content">Content</a><a href="#requests">Requests</a>
      </nav>

      <LearningPanel l={l} />

      <section id="accounts" className="admin-section">
        <h2>Accounts</h2>
        {!u ? <p className="hint">Accounts couldn&rsquo;t be loaded.</p> : (
          <>
            <div className="lp-grid">
              <div className="lp-kpi card"><div className="stat-l">Sign-ups</div><div className="lp-v">{u.total}</div><div className="hint">{u.week} in the last 7 days</div></div>
              <div className="lp-kpi card"><div className="stat-l">Email confirmed</div><div className="lp-v">{u.total ? Math.round((u.verified / u.total) * 100) : 0}%</div><div className="hint">{u.verified} of {u.total} clicked the link</div></div>
              <div className="lp-kpi card"><div className="stat-l">Signed in, last 7 days</div><div className="lp-v">{u.activeWeek}</div><div className="hint">accounts with a sign-in this week</div></div>
              <div className="lp-kpi card"><div className="stat-l">Shared a phone number</div><div className="lp-v">{u.withPhone}</div><div className="hint">optional at sign-up</div></div>
            </div>
            <p className="hint">Personal data: use only to run and support accounts. Don&rsquo;t export or message people for marketing without separate consent.</p>
            {u.recent.length === 0 ? <p className="hint">No sign-ups yet.</p> : (
              <div className="table-wrap"><table>
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Confirmed</th><th>Signed up</th><th>Last sign-in</th></tr></thead>
                <tbody>
                  {u.recent.map((x) => (
                    <tr key={x.email}>
                      <td>{x.name}</td><td>{x.email}</td><td>{x.phone || "–"}</td><td>{x.verified ? "✓ Yes" : "· Not yet"}</td>
                      <td className="hint">{new Date(x.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</td>
                      <td className="hint">{x.lastLoginAt ? new Date(x.lastLoginAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </>
        )}
      </section>

      <h2 id="traffic" className="admin-section">Traffic</h2>
      <p className="hint">Everyone who visited after agreeing to the privacy notice, learners or not.</p>
      <div className="stats">
        <Stat label="People (unique visitors)" w={v.visitors} />
        <Stat label="Page visits" w={v.visits} />
        <div className="stat card">
          <div className="stat-l">Came back</div>
          <div className="stat-v">{v.returning}</div>
          <div className="hint">people who visited on 2 or more days in the last 30 days</div>
        </div>
        {(["w1", "w4"] as const).map((k) => {
          const r = v.retention[k];
          return (
            <div key={k} className="stat card">
              <div className="stat-l">{k === "w1" ? "Week-1 return rate" : "Week-4 return rate"}</div>
              <div className="stat-v">{r.cohort ? `${Math.round((r.returned / r.cohort) * 100)}%` : "–"}</div>
              <div className="hint">
                {r.returned} of {r.cohort} new people came back {k === "w1" ? "within 7 days of their first visit" : "in their 4th week (days 22-28)"}
              </div>
            </div>
          );
        })}
        <div className="stat card">
          <div className="stat-l">Countries</div>
          <div className="stat-v">{v.countries.filter((c) => c.name !== "??").length}</div>
          <div className="hint">in the last 30 days</div>
        </div>
      </div>

      <section className="admin-section">
        <h2>People per day, last 30 days</h2>
        <Daily days={v.daily} />
      </section>

      <section id="features" className="admin-section">
        <h2>Which parts of Prodscope people use, last 30 days</h2>
        <RowsTable rows={v.features} label="Feature" empty="No visits recorded yet." />
      </section>

      <div className="two admin-section">
        <section>
          <h2>Countries</h2>
          <RowsTable rows={v.countries} label="Country" render={(c) => `${flag(c)} ${countryName(c)}`} empty="No visits recorded yet." />
        </section>
        <section>
          <h2>Cities</h2>
          <RowsTable rows={v.cities} label="City" render={(c) => (!c || c === "??" ? "Unknown" : c.replace(/, \?\?$/, ""))} empty="No visits recorded yet." />
        </section>
      </div>

      <div className="two admin-section">
        <section>
          <h2>Where they came from</h2>
          <RowsTable rows={v.sources} label="Source" render={(x) => x || "Direct or search"} empty="No visits recorded yet." />
        </section>
        <section>
          <h2>Devices</h2>
          <RowsTable rows={v.devices} label="Device" render={(x) => (x === "mobile" ? "Phone" : x === "desktop" ? "Computer" : "Unknown")} empty="No visits recorded yet." />
        </section>
      </div>

      <h2 id="content" className="admin-section">Teardowns and feedback</h2>
      <div className="stats">
        <Stat label="Teardown views" w={s.views} />
        <Stat label="New AI teardowns made" w={s.generations} />
        <Stat label="Practice feedback given" w={s.practice} />
        <div className="stat card">
          <div className="stat-l">Votes</div>
          <div className="stat-v">👍 {s.votes.up} · 👎 {s.votes.down}</div>
          <div className="hint">{s.totals.curated} curated and {s.totals.live} AI teardowns in the library</div>
        </div>
      </div>

      <div className="two">
        <section>
          <h2>Most viewed, last 30 days</h2>
          {s.topViewed.length === 0 ? <p className="hint">No views yet.</p> : (
            <table><tbody>
              {s.topViewed.map((t) => <tr key={t.slug}><td><Link href={`/t/${t.slug}`}>{t.company}</Link></td><td style={{ textAlign: "right" }}>{t.views}</td></tr>)}
            </tbody></table>
          )}
        </section>
        <section>
          <h2>Newest AI teardowns</h2>
          {s.recentLive.length === 0 ? <p className="hint">None yet.</p> : (
            <table><tbody>
              {s.recentLive.map((t) => <tr key={t.slug}><td><Link href={`/t/${t.slug}`}>{t.company}</Link></td><td className="hint">{t.domain}</td><td className="hint">{new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td></tr>)}
            </tbody></table>
          )}
        </section>
      </div>

      <section>
        <h2>Tracked links by campaign, last 30 days</h2>
        {s.sources.length === 0 ? <p className="hint">No tracked visits yet. Add ?utm_source=linkedin&amp;utm_campaign=your-post-name to the links you share.</p> : (
          <table><tbody>
            {s.sources.map((x) => <tr key={x.source}><td>{x.source}</td><td style={{ textAlign: "right" }}>{x.visits}</td></tr>)}
          </tbody></table>
        )}
      </section>

      <section id="requests">
        <h2>Privacy requests, grievances and reports</h2>
        <p className="hint">Acknowledge within 24 hours and resolve within 15 days. Reply from your own email; delete requests: remove the proof page or sync code they name.</p>
        {s.requests.length === 0 ? <p className="hint">None yet.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Type</th><th>Request</th><th>When</th></tr></thead>
            <tbody>
              {s.requests.map((r, i) => (
                <tr key={i}>
                  <td>{r.type}</td>
                  <td>{r.text}</td>
                  <td className="hint">{new Date(r.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>

      <section>
        <h2>Latest feedback</h2>
        {s.recentFeedback.length === 0 ? <p className="hint">No feedback yet.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Teardown</th><th>Vote</th><th>Comment</th><th>When</th></tr></thead>
            <tbody>
              {s.recentFeedback.map((f, i) => (
                <tr key={i}>
                  <td><Link href={`/t/${f.slug}`}>{f.company}</Link></td>
                  <td>{f.vote === "up" ? "👍" : f.vote === "down" ? "👎" : ""}</td>
                  <td>{f.comment}</td>
                  <td className="hint">{new Date(f.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
      <p className="hint">People are counted by a one-way code made from their network and browser, so no IP address is stored; one person on two devices counts as two. Bots, link previews and your own visits while logged in here are not counted. Location comes from Vercel and is usually right to the city. People tracking started when this dashboard went live; teardown view counts started on 27 Nov 2026.</p>
    </article>
  );
}
