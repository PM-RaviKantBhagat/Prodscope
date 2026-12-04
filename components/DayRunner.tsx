"use client";

import Link from "next/link";
import { useState } from "react";
import type { CoachFeedback, RetryFeedback } from "@/lib/ai";
import type { Background, Day } from "@/lib/curriculum";
import VoiceInput from "./VoiceInput";
import { addReview, patternsOf, saveCoach, useLearn } from "./useLearn";

const KEY_STORAGE = "teardown.apiKey";
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

async function coach(body: object) {
  let apiKey = "";
  try {
    apiKey = localStorage.getItem(KEY_STORAGE) ?? "";
  } catch {}
  const res = await fetch("/api/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, apiKey: apiKey || undefined }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "The coach couldn't respond. Try again.");
  return data;
}

/** One day of the apprenticeship: bridge and concept, answer out loud, coach feedback, retry the gap, model answer, reflection. */
export default function DayRunner({ day, total }: { day: Day; total: number }) {
  const s = useLearn();
  const rec = s.coach[String(day.day)];
  const bg = (s.background || "general") as Background;
  const [answer, setAnswer] = useState("");
  const [retry, setRetry] = useState("");
  const [reflection, setReflection] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);
  const pat = patternsOf(s);

  if (!s.ready) return <div className="kg-loading">Loading day {day.day}…</div>;

  const stage = !rec?.score ? (started || rec?.answer ? "answer" : "learn") : !rec.model ? "feedback" : !rec.done ? "reflect" : "done";

  async function submitAnswer() {
    setBusy(true);
    setError("");
    try {
      const { feedback } = (await coach({ action: "answer", day: day.day, background: bg, answer })) as { feedback: CoachFeedback };
      saveCoach(day.day, { at: new Date().toISOString(), answer, score: feedback.score, gapSkill: feedback.gapSkill, gap: feedback.gap, nudge: feedback.nudge, praise: feedback.praise, moves: feedback.moves });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitRetry(skip = false) {
    setBusy(true);
    setError("");
    try {
      const { retry: r } = (await coach({ action: "retry", day: day.day, background: bg, answer: rec!.answer, gap: rec!.gap, nudge: rec!.nudge, retry: skip ? "(The learner skipped the retry.)" : retry })) as { retry: RetryFeedback };
      saveCoach(day.day, { retry: skip ? "" : retry, fixed: skip ? "skipped" : r.fixed, lesson: r.lesson, model: r.modelAnswer });
      if (r.fixed !== "yes") addReview({ id: `day:${day.day}`, q: `Day ${day.day}: ${day.ask}`, a: r.lesson, why: rec!.gap, from: `/path/${day.day}` });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function finish() {
    saveCoach(day.day, { reflection, done: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const header = (
    <div className="dr-head">
      <Link href="/path" className="kg-back">← Your path</Link>
      <span className="dr-meta">Day {day.day} of {total} · Week {day.week} · about {day.minutes} min{day.fieldwork ? " · Fieldwork" : ""}</span>
    </div>
  );

  return (
    <div className="dr">
      {header}
      <h1 className="dr-title">{day.fieldwork && <span className="dr-tag">Fieldwork</span>}{day.title}</h1>
      <ol className="dr-steps" aria-label="Today's steps">
        {["Learn", "Answer", "Feedback", "Retry", "Reflect"].map((x, i) => {
          const idx = { learn: 0, answer: 1, feedback: 2, reflect: 4, done: 5 }[stage];
          return <li key={x} className={i < idx ? "done" : i === idx || (stage === "feedback" && i === 3) ? "cur" : ""}>{x}</li>;
        })}
      </ol>

      {stage === "learn" && (
        <section className="dr-card">
          {pat.total >= 3 && pat.top[0] && (
            <div className="dr-pattern">🧭 <b>Coach note:</b> in {pat.top[0].n} of your {pat.total} answers so far, your biggest gap was <b>{pat.top[0].skill.toLowerCase()}</b>. Watch for it today.</div>
          )}
          <div className="dr-bridge">
            <div className="dr-k">From your world</div>
            <p>{day.bridge[bg] ?? day.bridge.general}</p>
          </div>
          <div className="dr-k">The idea</div>
          <p className="dr-concept">{day.concept}</p>
          <div className="dr-example"><b>Example:</b> {day.example}</div>
          <button className="kg-next" onClick={() => setStarted(true)}>{day.fieldwork ? "I've done the fieldwork: report back →" : "I've got it: answer today's question →"}</button>
          {day.fieldwork && <p className="hint">Do the task first (today or over the next couple of days), then come back and tell the coach what you found.</p>}
        </section>
      )}

      {stage === "answer" && (
        <section className="dr-card">
          <div className="dr-k">Today&rsquo;s question</div>
          <p className="dr-ask">{day.ask}</p>
          <p className="hint">Answer out loud, like you would in an interview. About a minute. Don&rsquo;t worry about perfect words: the coach judges your thinking.</p>
          <VoiceInput value={answer} onChange={setAnswer} rows={6} context={`${day.title}. ${day.ask}`} placeholder="Tap the mic and think out loud, or type." disabled={busy} />
          {error && <div className="error">{error}</div>}
          <button className="kg-next" onClick={submitAnswer} disabled={busy || words(answer) < 12}>{busy ? "The coach is reading your answer…" : "Get feedback →"}</button>
          {words(answer) > 0 && words(answer) < 12 && <p className="hint">Say a little more first: a few sentences.</p>}
          <button className="link dr-back" onClick={() => setStarted(false)}>← Back to the idea</button>
        </section>
      )}

      {stage === "feedback" && rec && (
        <section className="dr-card">
          <div className="dr-score">
            <b>{rec.score}<small>/5</small></b>
            <div>
              <div className="dr-k">First answer</div>
              {rec.praise && <p>👍 {rec.praise}</p>}
            </div>
          </div>
          <ul className="dr-moves">
            {rec.moves?.map((m) => (
              <li key={m.move} className={m.met}>
                <span aria-hidden="true">{m.met === "yes" ? "✓" : m.met === "partly" ? "~" : "✗"}</span>
                <div>
                  <b>{m.move}</b>
                  {m.quote && <q>{m.quote}</q>}
                </div>
              </li>
            ))}
          </ul>
          <div className="dr-gap">
            <div className="dr-k">Your biggest gap · {rec.gapSkill}</div>
            <p>{rec.gap}</p>
            <p className="dr-nudge">🤔 {rec.nudge}</p>
          </div>
          <div className="dr-k">Retry just this part</div>
          <p className="hint">Answer the coach&rsquo;s question above. Fixing the gap yourself is where the learning sticks.</p>
          <VoiceInput value={retry} onChange={setRetry} rows={4} context={`${day.ask} ${rec.nudge}`} placeholder="Tap the mic and answer the coach's question." disabled={busy} />
          {error && <div className="error">{error}</div>}
          <button className="kg-next" onClick={() => submitRetry()} disabled={busy || words(retry) < 6}>{busy ? "Checking…" : "Check my retry →"}</button>
          <button className="link dr-back" onClick={() => submitRetry(true)} disabled={busy}>Skip the retry and see a strong answer</button>
          <details className="dr-yours"><summary>Your first answer</summary><p>{rec.answer}</p></details>
        </section>
      )}

      {stage === "reflect" && rec && (
        <section className="dr-card">
          {rec.fixed && rec.fixed !== "skipped" && (
            <div className={`dr-fixed ${rec.fixed}`}>{rec.fixed === "yes" ? "✓ Gap fixed." : rec.fixed === "partly" ? "~ Partly fixed." : "✗ Not fixed yet. It'll come back for review."}</div>
          )}
          <div className="dr-model">
            <div className="dr-k">How a strong candidate would answer</div>
            <ul>{rec.model?.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
          <div className="ks-line"><div className="ks-k">Remember</div><p>{rec.lesson}</p></div>
          <div className="dr-k">One line: what will you do differently next time?</div>
          <VoiceInput value={reflection} onChange={setReflection} rows={2} context="Reflection on what I'll do differently" placeholder="Say it in one sentence." />
          <button className="kg-next" onClick={finish} disabled={words(reflection) < 4}>Finish day {day.day} ✓</button>
        </section>
      )}

      {stage === "done" && rec && (
        <section className="dr-card dr-done">
          <div className="dr-done-h">🎉 Day {day.day} done</div>
          <p>Your score: <b>{rec.score}/5</b>{rec.fixed === "yes" ? ", and you fixed your gap." : "."} Your note to self: <i>&ldquo;{rec.reflection}&rdquo;</i></p>
          {rec.lesson && <div className="ks-line"><div className="ks-k">Today&rsquo;s lesson</div><p>{rec.lesson}</p></div>}
          {day.practice && (
            <div className="dr-practice">
              <b>Want more reps?</b> <Link className="wo-btn as-link small" href={day.practice.href}>{day.practice.label} →</Link>
            </div>
          )}
          <div className="hub-go">
            {day.day < total && <Link className="btn" href={`/path/${day.day + 1}`}>Preview day {day.day + 1} →</Link>}
            <Link className="btn ghost" href="/path">Back to your path</Link>
          </div>
          <details className="dr-yours"><summary>Review your answers</summary><p><b>First answer:</b> {rec.answer}</p>{rec.retry && <p><b>Retry:</b> {rec.retry}</p>}</details>
          <button className="link dr-back" onClick={() => saveCoach(day.day, { score: 0, model: undefined, done: false, retry: undefined, reflection: undefined })}>Redo this day</button>
        </section>
      )}
    </div>
  );
}
