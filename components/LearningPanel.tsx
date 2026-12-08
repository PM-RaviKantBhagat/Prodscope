import type { LearningStats } from "@/lib/learningStats";

/** Targets the product must hit to count as working. Shown next to each number so the owner sees status at a glance. */
const TARGETS = {
  activation: 40,
  retention: 40,
  repsPerLearner: 10,
  improved: 50,
  finish: 50,
};

type Status = "good" | "watch" | "low" | "none";
const LABEL: Record<Status, string> = { good: "✓ On target", watch: "◐ Close", low: "✕ Below target", none: "· Not enough data" };
const status = (v: number, target: number, n: number, min = 5): Status => (n < min ? "none" : v >= target ? "good" : v >= target * 0.7 ? "watch" : "low");

function Kpi({ label, value, sub, st, target, big }: { label: string; value: string; sub: string; st?: Status; target?: string; big?: boolean }) {
  return (
    <div className={`lp-kpi card ${big ? "big" : ""}`}>
      <div className="stat-l">{label}</div>
      <div className="lp-v">{value}</div>
      <div className="hint">{sub}</div>
      {st && <div className={`lp-st ${st}`}>{LABEL[st]}{target ? ` · target ${target}` : ""}</div>}
    </div>
  );
}

function Bar({ v, max }: { v: number; max: number }) {
  return <div className="bar" style={{ width: `${max ? Math.max(2, (v / max) * 100) : 0}%` }} />;
}

/** The product-success view: are people learning, coming back and improving? */
export default function LearningPanel({ l }: { l: LearningStats }) {
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() + 5.5 * 3_600_000 - (29 - i) * 86_400_000).toISOString().slice(0, 10));
  const byDay = new Map(l.daily.map((d) => [d.day, d]));
  const maxReps = Math.max(1, ...l.daily.map((d) => d.reps));
  const maxMove = Math.max(1, ...l.moves.map((m) => m.reps));
  const empty = l.reps.month === 0;

  return (
    <section id="success" className="admin-section lp">
      <h2>Product success</h2>
      <p className="hint">A &ldquo;learner&rdquo; is anyone who got at least one answer checked by the coach (a coached rep), in a case or a drill. People are counted by a one-way code, never by name or IP.</p>
      {empty ? (
        <div className="lp-empty card">
          <b>No coached reps yet.</b>
          <p className="hint">Numbers appear here as soon as someone checks a case step or a drill. Try a case yourself to see it fill in.</p>
        </div>
      ) : null}

      <div className="lp-grid">
        <Kpi big label="North star: reps per learner, last 7 days" value={String(l.repsPerLearnerWeek)} sub={`${l.reps.week} coached reps by ${l.learners.week} learners`} st={status(l.repsPerLearnerWeek, TARGETS.repsPerLearner, l.learners.week, 3)} target={`${TARGETS.repsPerLearner}+`} />
        <Kpi label="Learners" value={String(l.learners.today)} sub={`today · ${l.learners.week} in 7 days · ${l.learners.month} in 30 days`} />
        <Kpi label="Activation" value={`${l.activation.pct}%`} sub={`${l.activation.activated} of ${l.activation.newVisitors} new visitors (30 days) did a coached rep`} st={status(l.activation.pct, TARGETS.activation, l.activation.newVisitors, 10)} target={`${TARGETS.activation}%`} />
        <Kpi label="Learner week-1 return" value={l.learnerRetention.cohort ? `${l.learnerRetention.pct}%` : "–"} sub={`${l.learnerRetention.returned} of ${l.learnerRetention.cohort} learners did another rep within 7 days of their first`} st={status(l.learnerRetention.pct, TARGETS.retention, l.learnerRetention.cohort)} target={`${TARGETS.retention}%`} />
        <Kpi label="Improve on retry" value={l.quality.retried ? `${l.quality.improvedPct}%` : "–"} sub={`of ${l.quality.retried} retried steps scored higher the second time · avg lift ${l.quality.lift >= 0 ? "+" : ""}${l.quality.lift}`} st={status(l.quality.improvedPct, TARGETS.improved, l.quality.retried)} target={`${TARGETS.improved}%`} />
        <Kpi label="Average step score" value={`${l.quality.avgScore}/5`} sub={`first try ${l.quality.firstTry} · retries ${l.quality.retry || "–"} · ${l.quality.passRate}% scored 4+`} />
      </div>

      <div className="lp-row">
        <div className="card lp-card">
          <h3>Coached reps per day, last 30 days</h3>
          <div className="daily lp-daily">
            {days.map((d) => {
              const x = byDay.get(d);
              return <div key={d} title={`${d}: ${x?.reps ?? 0} reps by ${x?.learners ?? 0} learners`} style={{ height: `${((x?.reps ?? 0) / maxReps) * 100}%` }} />;
            })}
          </div>
          <div className="daily-labels"><span>30 days ago</span><span>Today</span></div>
        </div>
        <div className="card lp-card">
          <h3>How deep people go (30 days)</h3>
          <table>
            <tbody>
              {l.repsPerLearner.map((b) => (
                <tr key={b.label}><td>{b.label}</td><td className="num">{b.learners}</td><td style={{ width: "45%" }}><Bar v={b.learners} max={Math.max(1, ...l.repsPerLearner.map((x) => x.learners))} /></td></tr>
              ))}
            </tbody>
          </table>
          <p className="hint">Cases {l.split.cases} reps · drills {l.split.drills} reps · voice answers {l.voice.week} this week ({l.voice.month} in 30 days) · proof pages published {l.proofs.month}</p>
        </div>
      </div>

      <div id="cases" className="card lp-card">
        <h3>Cases: who starts, who finishes (30 days)</h3>
        <p className="hint">Target: {TARGETS.finish}% of starters finish. The step bar shows how many people reached each step; a sharp drop marks the step to fix.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Case</th><th className="num">Started</th><th className="num">Finished</th><th className="num">Avg score</th><th>Steps reached</th></tr></thead>
            <tbody>
              {l.cases.map((c) => (
                <tr key={c.slug}>
                  <td>{c.icon} {c.title}</td>
                  <td className="num">{c.started}</td>
                  <td className="num">{c.finished}{c.started ? <span className="hint"> ({c.finishPct}%)</span> : null}</td>
                  <td className="num">{c.avg || "–"}</td>
                  <td>
                    <div className="lp-steps" aria-label={c.steps.map((s) => `${s.name}: ${s.reached}`).join(", ")}>
                      {c.steps.map((s) => (
                        <span key={s.name} title={`${s.name}: ${s.reached} people`}>
                          <i style={{ height: `${c.started ? Math.max(6, (s.reached / Math.max(1, c.started)) * 100) : 6}%` }} />
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div id="skills" className="card lp-card">
        <h3>Thinking moves practised (30 days)</h3>
        <p className="hint">Low averages show where learners struggle most, and where the basics or the coach need work.</p>
        <table>
          <thead><tr><th>Move</th><th className="num">Reps</th><th className="num">Avg score</th><th style={{ width: "35%" }}></th></tr></thead>
          <tbody>
            {l.moves.map((m) => (
              <tr key={m.name}>
                <td>{m.icon} {m.name}</td>
                <td className="num">{m.reps}</td>
                <td className="num">{m.reps ? `${m.avg}/5` : "–"}</td>
                <td><Bar v={m.reps} max={maxMove} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
