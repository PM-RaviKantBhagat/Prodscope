import type { ProofData } from "@/lib/proof";


const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const LEVEL_CLASS = ["l0", "l1", "l2", "l3"];

/** The public proof of how someone thinks: levels on nine moves, cases solved and their best answers. */
export default function ProofView({ p }: { p: ProofData }) {
  return (
    <div className="pf">
      <header className="pf-head">
        <div className="dr-k">Product thinking proof</div>
        <h1>{p.name || "A Prodscope learner"}</h1>
        {p.headline && <p className="lede">{p.headline}</p>}
        <div className="th-stats">
          <span>🧠 {pl(p.totals.reps, "coached rep")}</span>
          <span>🧩 {pl(p.totals.cases, "case")} solved</span>
          <span>📅 {pl(p.totals.days, "day")} practised</span>
          {p.background && <span>💼 {p.background}</span>}
        </div>
      </header>
      <section>
        <div className="dr-k">Nine thinking moves</div>
        <div className="mg">
          {p.moves.map((m) => (
            <div key={m.id} className={`mg-item ${LEVEL_CLASS[m.level]}`}>
              <span className="mg-i" aria-hidden="true">{m.icon}</span>
              <b>{m.name}</b>
              <span className="mg-lvl">{m.levelName}{m.reps ? ` · ${pl(m.reps, "rep")} · avg ${m.avg}/5` : ""}</span>
              <span className="mg-bar"><i style={{ width: `${((m.level + (m.level === 3 ? 0 : 0.3)) / 3) * 100}%` }} /></span>
            </div>
          ))}
        </div>
      </section>
      {p.cases.length > 0 && (
        <section>
          <div className="dr-k">Cases solved</div>
          <ul className="cr-sum">{p.cases.map((c) => <li key={c.title} className={c.score >= 4 ? "pass" : c.score >= 3 ? "almost" : "retry"}><span>🧩</span><span>{c.title} ({c.company})</span><b>{c.score.toFixed(1)}/5</b></li>)}</ul>
        </section>
      )}
      {p.answers.length > 0 && (
        <section>
          <div className="dr-k">Answers in their own words</div>
          {p.answers.map((a) => (
            <div key={a.prompt} className="pf-ans">
              <small>{a.case} · {a.move} · scored {a.score}/5 by the coach</small>
              <b>{a.prompt}</b>
              <p>{a.answer}</p>
            </div>
          ))}
        </section>
      )}
      <p className="hint">Scores come from Prodscope&rsquo;s AI coach, which checks each step of a case against what strong APM candidates do. Updated {new Date(p.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.</p>
    </div>
  );
}
