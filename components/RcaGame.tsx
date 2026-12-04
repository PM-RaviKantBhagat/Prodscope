"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { KpiTree } from "@/lib/kpi/trees";
import { buildCase, type RcaCase, type RcaOption, type RcaRow } from "@/lib/rca";
import { addReview, addXp } from "./useLearn";
import ShareBar from "./ShareBar";

const XP_FOR_TRY = [10, 5, 2];

function Rows({ rows }: { rows: RcaRow[] }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.change)), 1);
  return (
    <div className="rc-rows">
      {rows.map((r) => (
        <div key={r.name} className={`rc-row ${r.worse && Math.abs(r.change) > 3 ? "bad" : ""}`}>
          <span className="rc-name">{r.name}</span>
          <span className="rc-bar"><i style={{ width: `${(Math.abs(r.change) / max) * 100}%` }} className={r.worse ? "worse" : "better"} /></span>
          <b className={r.worse ? "worse" : "better"}>{r.change > 0 ? "+" : ""}{r.change}%</b>
        </div>
      ))}
    </div>
  );
}

export default function RcaGame({ tree, next }: { tree: KpiTree; next: string }) {
  const [c, setC] = useState<RcaCase | null>(null);
  const [si, setSi] = useState(0);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [last, setLast] = useState<RcaOption | null>(null);
  const [xp, setXp] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setC(buildCase(tree));
  }, [tree]);
  if (!c) return <div className="kg-loading">Setting up the case…</div>;

  const step = c.steps[si];
  const solved = step.options.some((o) => o.ok && picked[`${si}:${o.text}`]);
  const tries = step.options.filter((o) => picked[`${si}:${o.text}`] !== undefined).length;

  function pick(o: RcaOption) {
    const k = `${si}:${o.text}`;
    if (solved || picked[k] !== undefined) return;
    setPicked((p) => ({ ...p, [k]: o.ok }));
    setLast(o);
    if (o.ok) {
      const t = tries + 1;
      setXp((x) => x + (XP_FOR_TRY[t - 1] ?? 1));
      if (t === 1) setFirstTry((n) => n + 1);
      else addReview({ id: `rca:${step.key}`, q: `Metric drop, ${step.stage.replace(/^\d+ · /, "")}: ${step.ask}`, a: o.text, why: step.lesson, from: "/rca" });
    } else setWrong((n) => n + 1);
  }

  function goNext() {
    setLast(null);
    if (si + 1 < c!.steps.length) {
      setSi(si + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      addXp(xp, `rca:${tree.slug}`, firstTry);
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (done) {
    return (
      <div className="rc-end">
        <div className="eyebrow">Case solved</div>
        <h1>You found why {c.company}&rsquo;s numbers fell.</h1>
        <div className="kg-stats">
          <div><b>+{xp}</b><span>points</span></div>
          <div><b>{firstTry}/{c.steps.length}</b><span>right first time</span></div>
          <div><b>{wrong}</b><span>wrong turns</span></div>
          <div><b>−{c.drop}%</b><span>{c.metric}</span></div>
        </div>
        <div className="ks-line"><div className="ks-k">What happened</div><p>{c.story}</p></div>
        <h2>The 6 steps you just used</h2>
        <ol className="rc-steps">
          {c.steps.map((s) => (
            <li key={s.key}><b>{s.stage.replace(/^\d+ · /, "")}:</b> {s.lesson.replace(/^Step \d+:?\s*/, "")}</li>
          ))}
        </ol>
        <div className="ks-interview">
          <div className="ks-k">🎤 Say it in a PM interview</div>
          <ol>
            <li>&ldquo;First I&rsquo;d check the drop is real: tracking, dashboards and whether the comparison week is fair.&rdquo;</li>
            <li>&ldquo;Then when and where: sudden or gradual, everywhere or in some cities, all platforms or one. That tells me if it&rsquo;s our change or something outside.&rdquo;</li>
            <li>&ldquo;Then I&rsquo;d split &lsquo;{c.metric}&rsquo; into its drivers and find which one moved. Here it was &lsquo;{c.culprit.driver}&rsquo;, driven by &lsquo;{c.culprit.leaf}&rsquo;.&rdquo;</li>
            <li>&ldquo;My hypothesis: {c.story}&rdquo;</li>
            <li>&ldquo;I&rsquo;d confirm it with data, fix the root cause, and add an alert on &lsquo;{c.culprit.leaf}&rsquo; so we catch it early next time.&rdquo;</li>
          </ol>
        </div>
        <ShareBar p={{ k: "rca", c: c.company, slug: tree.slug }} label="Share your case" />
        <div className="hub-go">
          <Link className="btn" href={`/rca/${next}`}>Next case →</Link>
          <button className="ghost" onClick={() => location.reload()}>New case for {c.company}</button>
          <Link className="btn ghost" href={`/kpi/${tree.slug}`}>Build {c.company}&rsquo;s KPI tree</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="kg rc">
      <div className="kg-top">
        <Link href="/rca" className="kg-back">← All cases</Link>
        <div className="kg-hud"><span className="kg-xp">⭐ {xp}</span></div>
      </div>
      <div className="kg-progress" aria-label={`Step ${si + 1} of ${c.steps.length}`}><i style={{ width: `${((si + (solved ? 1 : 0)) / c.steps.length) * 100}%` }} /></div>
      <div className="rc-case">🚨 <b>{c.company}</b>: {c.metric} is down <b>{c.drop}%</b> this week.</div>

      <div className="kg-q" key={si}>
        <div className="kg-label">{step.stage}</div>
        {step.data && (
          <div className="rc-data">
            <div className="rc-data-t">{step.data.title}{step.data.note && <small>{step.data.note}</small>}</div>
            {step.data.facts && <ul className="rc-facts">{step.data.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
            {step.data.rows && <Rows rows={step.data.rows} />}
          </div>
        )}
        <h1 className="kg-title">{step.ask}</h1>
        <div className="kg-deck rc-deck">
          {step.options.map((o) => {
            const st = picked[`${si}:${o.text}`];
            return (
              <button key={o.text} className={`kg-card ${st === true ? "right" : st === false ? "wrong" : ""}`} onClick={() => pick(o)} disabled={st !== undefined || solved}>
                <span className="kg-mark" aria-hidden="true">{st === true ? "✓" : st === false ? "✗" : ""}</span>
                {o.text}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`kg-feedback ${last ? (last.ok ? "ok" : "no") : ""}`} aria-live="polite">
        {!last && <p className="kg-idle">Pick one. Wrong picks cost nothing and tell you why.</p>}
        {last && !last.ok && (<><b>✗ Not quite. Try again.</b><p>{last.why}</p></>)}
        {last && last.ok && (
          <>
            <b>✓ {tries === 1 ? "Right first time!" : "Got it!"}</b>
            <p>{last.why}</p>
            <p className="kg-how"><em>The rule:</em> {step.lesson}</p>
            <button className="kg-next" onClick={goNext}>{si + 1 < c.steps.length ? "Next step →" : "See the full story →"}</button>
          </>
        )}
      </div>
    </div>
  );
}
