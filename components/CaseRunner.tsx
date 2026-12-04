"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { StepFeedback } from "@/lib/ai";
import { CASES, type Case } from "@/lib/cases";
import { LEVELS, masteryOf, moveById, weakestMove } from "@/lib/moves";
import { celebrate, celebrateAt } from "./celebrate";
import StepFeedbackView, { verdictOf } from "./StepFeedbackView";
import VoiceInput from "./VoiceInput";
import { bumpCombo, checkRep, words } from "./trainApi";
import { addRep, addReview, finishCase, resetCase, saveCaseStep, setCaseCurrent, useLearn } from "./useLearn";

/** A case solved one step at a time. Each step is checked before you move on. */
export default function CaseRunner({ c }: { c: Case }) {
  const s = useLearn();
  const rec = s.cases[c.slug];
  const idx = Math.min(rec?.current ?? 0, c.steps.length);
  const step = c.steps[idx];
  const sr = step ? rec?.steps[step.id] : undefined;
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showStrong, setShowStrong] = useState(false);
  const [briefOpen, setBriefOpen] = useState(true);
  const [toast, setToast] = useState("");
  const [combo, setCombo] = useState(0);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAnswer(sr?.answer ?? "");
    setShowStrong(false);
    setError("");
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.slug, idx, s.ready]);

  useEffect(() => {
    if (rec && (rec.current ?? 0) > 0) setBriefOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.ready]);

  if (!s.ready) return <div className="kg-loading">Loading the case…</div>;

  const finished = idx >= c.steps.length;
  const move = step ? moveById(step.move)! : null;
  const feedback = sr?.score ? sr : undefined;

  const earlier = c.steps
    .slice(0, idx)
    .map((x) => `${x.prompt}\n→ ${rec?.steps[x.id]?.answer ?? "(skipped)"}`)
    .join("\n\n");

  async function check() {
    if (!step) return;
    setBusy(true);
    setError("");
    const tries = (sr?.tries ?? 0) + 1;
    try {
      const f: StepFeedback = await checkRep({ action: "step", case: c.slug, step: step.id, background: s.background || "general", answer, earlier, attempt: tries });
      saveCaseStep(c.slug, step.id, { answer: answer.trim(), score: f.score, tries, good: f.good, missing: f.missing, nudge: f.nudge, basic: f.basic, passed: f.score >= 4 });
      const { combo: n } = bumpCombo(f.score >= 4);
      setCombo(n);
      if (f.score >= 4) {
        setShowStrong(true);
        setTimeout(() => celebrateAt(document.querySelector(".sf-score"), f.score === 5 ? "⭐" : undefined, f.score === 5 ? 44 : 28), 80);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (!step || !sr) return;
    const before = masteryOf(s.reps, step.move).level;
    const after = masteryOf(addRep(step.move, sr.score, `case:${c.slug}:${step.id}`).reps, step.move).level;
    if (sr.score < 4) addReview({ id: `case:${c.slug}:${step.id}`, q: `${c.company}: ${step.prompt}`, a: step.strong.join(" "), why: sr.missing, from: `/cases/${c.slug}` });
    setToast(after > before ? `Level up! ${moveById(step.move)!.icon} ${LEVELS[after].name}` : sr.score >= 4 ? "+10 XP" : sr.score === 3 ? "+6 XP" : "+3 XP");
    setTimeout(() => setToast(""), after > before ? 2400 : 1600);
    if (after > before) celebrate({ emoji: moveById(step.move)!.icon, count: 50 });
    const n = idx + 1;
    setCaseCurrent(c.slug, n);
    if (n >= c.steps.length) {
      const scores = c.steps.map((x) => (x.id === step.id ? sr.score : rec?.steps[x.id]?.score ?? 0));
      finishCase(c.slug, scores.reduce((a, b) => a + b, 0) / scores.length);
      setTimeout(() => celebrate({ emoji: "🎉", count: 70 }), 350);
    }
    top.current?.scrollIntoView({ behavior: "smooth" });
  }

  const header = (
    <div className="cr-head" ref={top}>
      <Link href="/cases" className="kg-back">← All cases</Link>
      <span className="dr-meta">{c.level} · about {c.minutes} min</span>
    </div>
  );

  const dots = (
    <ol className="cr-dots" aria-label="Steps">
      {c.steps.map((x, i) => {
        const r = rec?.steps[x.id];
        const m = moveById(x.move)!;
        const state = i < idx ? (r && r.score >= 4 ? "pass" : "done") : i === idx ? "cur" : "";
        return (
          <li key={x.id} className={state} title={`${i + 1}. ${m.name}`}>
            <span aria-hidden="true">{m.icon}</span>
            <small>{i < idx && r ? `${r.score}/5` : m.name.split(" ")[0]}</small>
          </li>
        );
      })}
    </ol>
  );

  if (finished) {
    const scores = c.steps.map((x) => ({ x, r: rec?.steps[x.id] }));
    const avg = scores.reduce((n, y) => n + (y.r?.score ?? 0), 0) / c.steps.length;
    const weakest = [...scores].sort((a, b) => (a.r?.score ?? 0) - (b.r?.score ?? 0))[0];
    const wm = moveById(weakest.x.move)!;
    const nextCase = CASES.find((k) => k.slug !== c.slug && !s.cases[k.slug]?.done) ?? CASES.find((k) => k.slug !== c.slug)!;
    const drillMove = weakest.r && weakest.r.score < 4 ? wm.id : weakestMove(s.reps);
    return (
      <div className="cr">
        {header}
        <h1 className="dr-title">{c.icon} {c.title}</h1>
        {dots}
        <section className="dr-card dr-done">
          <div className="dr-done-h">🎉 Case solved</div>
          <p>Average step score: <b>{avg.toFixed(1)}/5</b>. {avg >= 4 ? "That's interview-ready thinking." : avg >= 3 ? "Solid. One or two moves to sharpen." : "Good first attempt. The weak steps are queued for review."}</p>
          <ul className="cr-sum">
            {scores.map(({ x, r }) => (
              <li key={x.id} className={verdictOf(r?.score ?? 0)}>
                <span>{moveById(x.move)!.icon}</span>
                <span>{moveById(x.move)!.name}</span>
                <b>{r?.score ?? 0}/5</b>
              </li>
            ))}
          </ul>
          <div className="ks-line"><div className="ks-k">Remember</div><p>{c.lesson}</p></div>
          <div className="cr-next">
            <div className="dr-k">Keep going</div>
            <Link className="kg-next as-link" href={`/drills/${drillMove}`}>{moveById(drillMove)!.icon} Drill your weakest move: {moveById(drillMove)!.name} →</Link>
            <Link className="btn ghost" href={`/cases/${nextCase.slug}`}>Next case: {nextCase.icon} {nextCase.title} →</Link>
          </div>
          {c.teardown && <p className="hint">Want the real-world picture? <Link href={`/t/${c.teardown}`}>Read the teardown of a similar real product</Link>.</p>}
          <button className="link dr-back" onClick={() => resetCase(c.slug)}>Solve this case again</button>
        </section>
      </div>
    );
  }

  return (
    <div className="cr">
      {header}
      {toast && <div className={`cr-toast ${toast.startsWith("Level") ? "lvl" : ""}`}>{toast}</div>}
      <h1 className="dr-title">{c.icon} {c.title}</h1>
      <p className="cr-like">{c.company} is {c.like}. Skills: {c.skills}.</p>
      {dots}

      <section className={`dr-card cr-brief ${briefOpen ? "" : "closed"}`}>
        <button className="cr-brief-h" onClick={() => setBriefOpen(!briefOpen)} aria-expanded={briefOpen}>
          <span className="dr-k">The case</span>
          <span>{briefOpen ? "Hide ▴" : "Show the brief and data ▾"}</span>
        </button>
        {briefOpen && (
          <>
            <p>{c.brief}</p>
            <div className="dr-k">Data</div>
            <ul className="cr-data">{c.data.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="cr-task"><b>Your task:</b> {c.task}</p>
          </>
        )}
      </section>

      {step && move && (
        <section className="dr-card cr-step">
          <div className="cr-step-h">
            <span className="cr-move">{move.icon} {move.name}</span>
            <span className="dr-meta">Step {idx + 1} of {c.steps.length}</span>
          </div>
          {combo >= 2 && <div className="cr-combo">🔥 {combo} strong steps in a row</div>}
          <p className="dr-ask">{step.prompt}</p>
          <p className="hint">{move.short} Say it out loud, like in an interview.</p>
          <VoiceInput value={answer} onChange={setAnswer} rows={5} context={`${c.company}. ${step.prompt}`} placeholder="Tap the mic and think out loud, or type." disabled={busy} />
          {error && <div className="error">{error}</div>}
          {!feedback || answer.trim() !== feedback.answer ? (
            <button className="kg-next" onClick={check} disabled={busy || words(answer) < 8}>
              {busy ? "The coach is reading (10–30 sec)…" : feedback ? "Check again →" : "Check this step →"}
            </button>
          ) : null}
          {words(answer) > 0 && words(answer) < 8 && <p className="hint">Say a little more: a couple of sentences.</p>}

          {feedback && answer.trim() === feedback.answer && (
            <>
              <StepFeedbackView f={{ score: feedback.score, good: feedback.good ?? "", missing: feedback.missing ?? "", nudge: feedback.nudge ?? "", basic: feedback.basic ?? "none" }} background={s.background} />
              {feedback.score < 4 && <p className="hint">Edit your answer above to fix the gap and check again. Fixing it yourself is where the learning sticks.</p>}
              {(showStrong || feedback.score >= 4 || feedback.tries >= 2) ? (
                <details className="cr-strong" open={showStrong}>
                  <summary>How a strong candidate would answer this step</summary>
                  <ul>{step.strong.map((x) => <li key={x}>{x}</li>)}</ul>
                </details>
              ) : (
                <button className="link dr-back" onClick={() => setShowStrong(true)}>I&rsquo;m stuck: show me a strong answer</button>
              )}
              {(feedback.score >= 4 || showStrong || feedback.tries >= 2) && (
                <button className="kg-next" onClick={next}>{idx + 1 < c.steps.length ? `Next step: ${moveById(c.steps[idx + 1].move)!.name} →` : "Finish the case →"}</button>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
