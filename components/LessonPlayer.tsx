"use client";

import Link from "next/link";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { lessonKey } from "@/lib/path/shared";
import type { Card, Lesson } from "@/lib/path/schema";
import { celebrate } from "./celebrate";
import EstimateCard, { estimateOf, fmtIN } from "./EstimateCard";
import PlanCard, { planTotals } from "./PlanCard";
import SqlCard from "./SqlCard";
import ThresholdCard from "./ThresholdCard";
import { bestPlan } from "@/lib/path/plan";
import { runSql, sameResult, sqlReady } from "./sqlEngine";
import { addReview, addXp } from "./useLearn";

type Verdict = "right" | "close" | "wrong";
/** pick/spot: chosen index. order: original step indexes in the chosen order. sort: bucket per item. tree: chosen option indexes. */
type Answer = number | number[] | string;
type Result = { verdict: Verdict; why: string; correct?: string };

const shuffled = (n: number, avoidIdentity = false) => {
  for (let tries = 0; tries < 8; tries++) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (!avoidIdentity || a.some((v, i) => v !== i)) return a;
  }
  return Array.from({ length: n }, (_, i) => n - 1 - i);
};

/** The right answer in words, for feedback and the review queue. */
function correctText(c: Card): string {
  switch (c.type) {
    case "pick": return c.options.find((o) => o.grade === "best")!.text;
    case "order": return c.steps.map((s, i) => `${i + 1}. ${s}`).join("  ");
    case "sort": return c.items.map((x) => `${x.text} → ${c.buckets[x.bucket]}`).join("; ");
    case "spot": return `The weak line: ${c.lines[c.wrong]}`;
    case "tree": return c.correct.map((i) => c.options[i]).join(", ");
    case "sql": return c.solution;
    case "threshold": {
      const [lo, hi] = c.accept;
      return `a setting from ${c.points[lo].label}${hi > lo ? ` to ${c.points[hi].label}` : ""}`;
    }
    case "plan": {
      const b = bestPlan(c.items, c.capacity);
      return `${b.picks.map((i) => c.items[i].text).join(" + ")} (impact ${b.impact})`;
    }
    case "estimate": {
      const best = c.steps.map((s) => s.options.find((o) => o.grade === "best")!);
      return `${best.map((o) => o.text).join(" x ")} ≈ ${fmtIN(best.reduce((p, o) => p * o.value, 1))} ${c.unit}`;
    }
  }
}

function grade(c: Card, a: Answer): Result {
  switch (c.type) {
    case "pick": {
      const o = c.options[a as number];
      const best = c.options.find((x) => x.grade === "best")!;
      const verdict: Verdict = o.grade === "best" ? "right" : o.grade === "okay" ? "close" : "wrong";
      return { verdict, why: o.why, correct: verdict === "right" ? undefined : `Best answer: ${best.text}. ${best.why}` };
    }
    case "order": {
      const ok = (a as number[]).every((v, i) => v === i);
      return { verdict: ok ? "right" : "wrong", why: c.why, correct: ok ? undefined : correctText(c) };
    }
    case "sort": {
      const ok = c.items.every((x, i) => (a as number[])[i] === x.bucket);
      return { verdict: ok ? "right" : "wrong", why: c.why };
    }
    case "spot": {
      const ok = a === c.wrong;
      return { verdict: ok ? "right" : "wrong", why: c.why, correct: ok ? undefined : correctText(c) };
    }
    case "tree": {
      const pick = new Set(a as number[]);
      const ok = pick.size === c.correct.length && c.correct.every((i) => pick.has(i));
      return { verdict: ok ? "right" : "wrong", why: c.why, correct: ok ? undefined : `True drivers: ${correctText(c)}` };
    }
    case "threshold": {
      const i = a as number;
      const [lo, hi] = c.accept;
      const verdict: Verdict = i >= lo && i <= hi ? "right" : i === lo - 1 || i === hi + 1 ? "close" : "wrong";
      const lead = verdict === "right" ? "That setting fits this situation." : i < lo ? "Too lenient for this situation." : "Too strict for this situation.";
      return { verdict, why: `${lead} ${c.why}`, correct: verdict === "right" ? undefined : `Better: ${correctText(c)}` };
    }
    case "plan": {
      const got = planTotals(c, a as number[]).impact;
      const best = bestPlan(c.items, c.capacity).impact;
      const ratio = got / best;
      const verdict: Verdict = ratio >= 0.9 ? "right" : ratio >= 0.7 ? "close" : "wrong";
      const lead = verdict === "right" ? "That's as good as the best plan, or very close." : `Your plan gets ${Math.round(ratio * 100)}% of the best possible impact.`;
      return { verdict, why: `${lead} ${c.why}`, correct: verdict === "right" ? undefined : `Best plan: ${correctText(c)}` };
    }
    case "estimate": {
      const v = estimateOf(c, a as number[]);
      const [lo, hi] = c.range;
      const verdict: Verdict = v >= lo && v <= hi ? "right" : v >= lo / 3 && v <= hi * 3 ? "close" : "wrong";
      const lead = verdict === "right" ? "Your estimate lands in the realistic range." : v < lo ? "Your estimate is too low." : "Your estimate is too high.";
      return { verdict, why: `${lead} ${c.why}`, correct: verdict === "right" ? undefined : `Stronger assumptions: ${correctText(c)}` };
    }
    case "sql": {
      const got = runSql(a as string);
      if ("error" in got) return { verdict: "wrong", why: `Your query returned an error: ${got.error}`, correct: `One correct query: ${c.solution}. ${c.why}` };
      const ok = sameResult(got, runSql(c.solution), /\border\s+by\b/i.test(c.solution));
      return { verdict: ok ? "right" : "wrong", why: ok ? c.why : `Your result doesn't match the expected result (both are shown under your query). ${c.why}`, correct: ok ? undefined : `One correct query: ${c.solution}` };
    }
  }
}

const ready = (c: Card, a: Answer | null) => {
  if (a === null) return false;
  if (c.type === "order") return (a as number[]).length === c.steps.length;
  if (c.type === "sort") return (a as number[]).every((b) => b >= 0);
  if (c.type === "tree") return (a as number[]).length > 0;
  if (c.type === "threshold") return typeof a === "number";
  if (c.type === "plan") return (a as number[]).length > 0 && planTotals(c, a as number[]).effort <= c.capacity;
  if (c.type === "estimate") return (a as number[]).every((p) => p >= 0);
  if (c.type === "sql") return typeof a === "string" && a.trim().length > 0 && sqlReady();
  return true;
};

const initial = (c: Card): Answer | null => (c.type === "order" || c.type === "tree" ? [] : c.type === "sort" ? c.items.map(() => -1) : c.type === "sql" ? c.starter ?? "" : c.type === "estimate" ? c.steps.map(() => -1) : c.type === "plan" ? [] : null);

const HINT: Record<Card["type"], string> = {
  pick: "Choose the best answer.",
  order: "Tap the steps in the right order. Tap a placed step to take it back.",
  sort: "Put each item in a group.",
  spot: "Tap the weak line.",
  tree: "Select every true driver.",
  sql: "Write a query, run it to see the result, then press Check.",
  threshold: "Drag the slider and watch both numbers change. Pick the setting that fits the situation.",
  plan: "Tap requests to add them to the sprint. Stay within capacity and aim for the most impact.",
  estimate: "Pick one assumption for each step. Your estimate updates as you go.",
};

export default function LessonPlayer({ lesson, segmentTitle, unitTitle, next }: { lesson: Lesson; segmentTitle: string; unitTitle: string; next: { id: string; title: string } | null }) {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<"teach" | "play" | "done">("teach");
  const [teachIdx, setTeachIdx] = useState(0);
  const [queue, setQueue] = useState<number[]>(() => lesson.cards.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(() => initial(lesson.cards[0]));
  const [result, setResult] = useState<Result | null>(null);
  const [first, setFirst] = useState<Record<number, Verdict>>({});
  const [summary, setSummary] = useState<{ stars: number; xp: number; right: number; total: number; reviews: number } | null>(null);
  // Shuffles are made once, after mount, so server and browser render the same HTML.
  const [perm, setPerm] = useState<number[][]>([]);

  useEffect(() => {
    setPerm(lesson.cards.map((c) => (c.type === "pick" ? shuffled(c.options.length) : c.type === "order" ? shuffled(c.steps.length, true) : [])));
    setMounted(true);
  }, [lesson]);

  // Each new card or the result screen starts at the top, like turning a page.
  useEffect(() => {
    if (mounted) window.scrollTo({ top: 0 });
  }, [pos, phase, mounted]);

  const idx = queue[pos];
  const card = lesson.cards[idx];
  const total = lesson.cards.length;
  const progress = phase === "done" ? 100 : phase === "teach" ? 0 : Math.round((Math.min(pos, total) / total) * 100);


  const check = () => {
    if (!card || answer === null || !ready(card, answer)) return;
    const r = grade(card, answer);
    setResult(r);
    if (first[idx] === undefined) {
      setFirst((f) => ({ ...f, [idx]: r.verdict }));
      // A miss comes back once at the end of the lesson, like a second chance.
      if (r.verdict === "wrong") setQueue((q) => [...q, idx]);
    }
  };

  const finish = (results: Record<number, Verdict>) => {
    const score = lesson.cards.reduce((n, _, i) => n + (results[i] === "right" ? 1 : results[i] === "close" ? 0.5 : 0), 0) / total;
    const stars = score >= 0.9 ? 3 : score >= 0.7 ? 2 : 1;
    const xp = 10 + (stars === 3 ? 5 : 0);
    let reviews = 0;
    lesson.cards.forEach((c, i) => {
      if (results[i] === "right") return;
      reviews++;
      const why = c.type === "pick" ? c.options.find((o) => o.grade === "best")!.why : c.why;
      addReview({ id: `${lesson.id}-c${i + 1}`, q: c.prompt, a: correctText(c), why, from: lesson.title });
    });
    addXp(xp, lessonKey(lesson.id), stars);
    setSummary({ stars, xp, right: Object.values(results).filter((v) => v === "right").length, total, reviews });
    setPhase("done");
    if (stars === 3) celebrate({ emoji: "⭐" });
  };

  const advance = () => {
    if (pos + 1 >= queue.length) return finish(first);
    // Reset the answer in the same update as the move, so a card never sees the previous card's answer.
    setPos(pos + 1);
    setAnswer(initial(lesson.cards[queue[pos + 1]]));
    setResult(null);
  };

  if (!mounted) return <div className="lp" aria-busy="true"><div className="lp-skel" /></div>;

  return (
    <div className="lp">
      <div className="lp-top">
        <Link href="/path" className="lp-exit" aria-label="Leave lesson and go back to the path">✕</Link>
        <div className="pth-bar lp-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress"><i style={{ width: `${progress}%` }} /></div>
        {phase === "play" && <span className="lp-count">{Math.min(pos + 1, total)}/{total}</span>}
      </div>

      {phase === "teach" && (
        <div className="lp-body">
          <div className="lp-eyebrow">{segmentTitle} · {unitTitle}</div>
          <h1>{lesson.title}</h1>
          <div className="lp-teach" key={teachIdx}>
            <span aria-hidden="true">💡</span>
            <p>{lesson.teach[teachIdx]}</p>
          </div>
          <div className="lp-dots" aria-hidden="true">{lesson.teach.map((_, i) => <i key={i} className={i === teachIdx ? "on" : ""} />)}</div>
          <div className="lp-bar">
            <button className="btn" onClick={() => (teachIdx + 1 < lesson.teach.length ? setTeachIdx(teachIdx + 1) : setPhase("play"))}>
              {teachIdx + 1 < lesson.teach.length ? "Next" : "Start practice"}
            </button>
          </div>
        </div>
      )}

      {phase === "play" && card && (
        <div className="lp-body">
          {pos >= total && <div className="lp-again">↻ Second try</div>}
          <h2 className="lp-prompt">{card.prompt}</h2>
          <p className="lp-hint">{HINT[card.type]}</p>
          <CardView card={card} perm={perm[idx] ?? []} answer={answer} setAnswer={setAnswer} checked={!!result} />
          <div className={`lp-bar ${result ? `fb ${result.verdict}` : ""}`} aria-live="polite">
            {result && (
              <div className="lp-fb">
                <b>{result.verdict === "right" ? "✓ Correct" : result.verdict === "close" ? "≈ Close, but not the best" : "✗ Not quite"}</b>
                <p>{result.why}</p>
                {result.correct && <p className="lp-correct">{result.correct}</p>}
                {result.verdict === "wrong" && first[idx] === "wrong" && pos < total && <p className="lp-note">This card will come back at the end.</p>}
              </div>
            )}
            {result ? (
              <button className="btn" onClick={advance} autoFocus>Continue</button>
            ) : (
              <button className="btn" onClick={check} disabled={!ready(card, answer)}>Check</button>
            )}
          </div>
        </div>
      )}

      {phase === "done" && summary && (
        <div className="lp-body lp-done">
          <div className="lp-stars" aria-label={`${summary.stars} of 3 stars`}>{"★".repeat(summary.stars)}<span>{"★".repeat(3 - summary.stars)}</span></div>
          <h1>Lesson complete</h1>
          <div className="lp-summary">
            <div><b>+{summary.xp}</b><span>XP</span></div>
            <div><b>{summary.right}/{summary.total}</b><span>right first time</span></div>
            <div><b>{summary.reviews}</b><span>{summary.reviews === 1 ? "card" : "cards"} to review</span></div>
          </div>
          {summary.reviews > 0 && <p className="lp-note">Cards you missed come back for review tomorrow, then after 3 and 7 days.</p>}
          <div className="lp-actions">
            {lesson.practice && <Link className="btn ghost lp-practice" href={lesson.practice.href}>{lesson.practice.href.startsWith("/rca") ? "🚨" : "🌳"} {lesson.practice.label}</Link>}
            {next ? <Link className="btn" href={`/path/${next.id}`}>Next: {next.title}</Link> : <Link className="btn" href="/path">Back to the path</Link>}
            <Link className="btn ghost" href="/path">See the path</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function CardView({ card, perm, answer, setAnswer, checked }: { card: Card; perm: number[]; answer: Answer | null; setAnswer: Dispatch<SetStateAction<Answer | null>>; checked: boolean }) {
  const list = Array.isArray(answer) ? answer : [];
  switch (card.type) {
    case "pick":
      return (
        <div className="lp-opts" role="radiogroup" aria-label="Answers">
          {perm.map((i) => {
            const o = card.options[i];
            const chosen = answer === i;
            const mark = checked && (o.grade === "best" ? "good" : chosen ? (o.grade === "okay" ? "close" : "bad") : "");
            return (
              <button key={i} role="radio" aria-checked={chosen} disabled={checked} className={`lp-opt ${chosen ? "on" : ""} ${mark || ""}`} onClick={() => setAnswer(i)}>
                {o.text}
                {mark === "good" && <span className="lp-tag">✓ Best</span>}
                {mark === "close" && <span className="lp-tag">≈ Okay</span>}
                {mark === "bad" && <span className="lp-tag">✗</span>}
              </button>
            );
          })}
        </div>
      );
    case "order": {
      const left = perm.filter((i) => !list.includes(i));
      return (
        <div className="lp-order">
          <ol className="lp-slots" aria-label="Your order">
            {card.steps.map((_, k) => {
              const i = list[k];
              const mark = checked && i !== undefined ? (i === k ? "good" : "bad") : "";
              return (
                <li key={k} className={mark}>
                  {i === undefined ? (
                    <span className="lp-empty">Step {k + 1}</span>
                  ) : (
                    <button disabled={checked} onClick={() => setAnswer((prev) => (prev as number[]).filter((x) => x !== i))} aria-label={`Remove: ${card.steps[i]}`}>
                      <span className="lp-num">{k + 1}</span>{card.steps[i]}{mark === "good" ? " ✓" : mark === "bad" ? " ✗" : ""}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          {left.length > 0 && !checked && (
            <div className="lp-pool" aria-label="Steps to place">
              {left.map((i) => <button key={i} className="lp-opt" onClick={() => setAnswer((prev) => ((prev as number[]).includes(i) ? prev : [...(prev as number[]), i]))}>{card.steps[i]}</button>)}
            </div>
          )}
        </div>
      );
    }
    case "sort":
      return (
        <ul className="lp-sort">
          {card.items.map((x, i) => {
            const mark = checked ? (list[i] === x.bucket ? "good" : "bad") : "";
            return (
              <li key={i} className={mark}>
                <span className="lp-sort-t">{x.text}{mark === "bad" && <small> → {card.buckets[x.bucket]}</small>}</span>
                <span className="lp-seg" role="radiogroup" aria-label={`Group for: ${x.text}`}>
                  {card.buckets.map((b, k) => (
                    <button key={k} role="radio" aria-checked={list[i] === k} disabled={checked} className={list[i] === k ? "on" : ""} onClick={() => setAnswer((prev) => (prev as number[]).map((v, j) => (j === i ? k : v)))}>
                      {b}
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      );
    case "spot":
      return (
        <div className="lp-opts" role="radiogroup" aria-label="Lines">
          {card.lines.map((l, i) => {
            const chosen = answer === i;
            const mark = checked && (i === card.wrong ? "bad-line" : chosen ? "close" : "");
            return (
              <button key={i} role="radio" aria-checked={chosen} disabled={checked} className={`lp-opt lp-line ${chosen ? "on" : ""} ${mark || ""}`} onClick={() => setAnswer(i)}>
                {l}
                {mark === "bad-line" && <span className="lp-tag">✗ Weak line</span>}
              </button>
            );
          })}
        </div>
      );
    case "threshold":
      return <ThresholdCard card={card} value={typeof answer === "number" ? answer : null} setValue={setAnswer} checked={checked} />;
    case "plan":
      return <PlanCard card={card} picks={list} setPicks={setAnswer} checked={checked} />;
    case "estimate":
      return <EstimateCard card={card} picks={list} setPicks={setAnswer} checked={checked} />;
    case "sql":
      return <SqlCard solution={card.solution} query={typeof answer === "string" ? answer : ""} setQuery={(q) => setAnswer(q)} checked={checked} />;
    case "tree":
      return (
        <div>
          <div className="lp-root">🎯 {card.root}</div>
          <div className="lp-opts" role="group" aria-label="Possible drivers">
            {card.options.map((o, i) => {
              const on = list.includes(i);
              const truth = card.correct.includes(i);
              const mark = checked && (truth ? "good" : on ? "bad" : "");
              return (
                <button key={i} aria-pressed={on} disabled={checked} className={`lp-opt ${on ? "on" : ""} ${mark || ""}`} onClick={() => setAnswer((prev) => { const l = prev as number[]; return l.includes(i) ? l.filter((x) => x !== i) : [...l, i]; })}>
                  {o}{mark === "good" && <span className="lp-tag">✓</span>}{mark === "bad" && <span className="lp-tag">✗</span>}
                </button>
              );
            })}
          </div>
        </div>
      );
  }
}
