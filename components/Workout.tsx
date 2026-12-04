"use client";

import Link from "next/link";
import { useState } from "react";
import type { Card } from "@/lib/cards";
import Reminder from "./Reminder";
import ShareBar from "./ShareBar";
import { WORKOUT_BONUS as BONUS, WORKOUT_TASKS as TASKS, addReview, addXp, gradeReview, markTask, useLearn } from "./useLearn";

type Props = {
  day: string;
  slug: string;
  company: string;
  oneLiner: string;
  cards: Card[];
  question: { question: string; hint: string } | null;
  idea: { title: string; text: string; tryIt: string };
};


/** The daily 10-minute PM workout: one idea, one KPI tree, five flashcards, one interview question, plus reviews. */
export default function Workout({ day, slug, company, oneLiner, cards, question, idea }: Props) {
  const s = useLearn();
  const done = s.todayTasks;
  const count = TASKS.filter((t) => done.includes(t)).length;
  const allDone = count === TASKS.length;

  function complete(task: string, xp: number) {
    if (done.includes(task)) return;
    addXp(xp);
    markTask(task);
  }

  if (!s.ready) return <div className="kg-loading">Loading your workout…</div>;

  return (
    <div className="wo">
      <div className="wo-head">
        <div>
          <div className="eyebrow">Today&rsquo;s PM workout · about 10 minutes</div>
          <h1>{allDone ? "Workout done. See you tomorrow!" : "Train your product brain."}</h1>
        </div>
        <div className="wo-ring" style={{ "--p": count / TASKS.length } as React.CSSProperties} aria-label={`${count} of ${TASKS.length} done`}>
          <b>{count}/{TASKS.length}</b>
        </div>
      </div>
      <div className="wo-stats">
        <span className={`wo-pill ${s.streak > 0 ? "hot" : ""}`}>🔥 {s.streak} day streak</span>
        <span className="wo-pill">⭐ {s.xp} points</span>
        <span className="wo-pill">Level {s.level}</span>
        <span className="wo-pill" title="A missed day won't break your streak while you have freezes left">🧊 {s.freezesLeft} streak freezes</span>
      </div>

      {s.due.length > 0 && <Review items={s.due.slice(0, 8)} />}

      <Step n={1} title="Today's PM idea" done={done.includes("idea")}>
        <h3 className="wo-idea">{idea.title}</h3>
        <p>{idea.text}</p>
        <div className="wo-try"><b>Try it (1 minute):</b> {idea.tryIt}</div>
        {!done.includes("idea") && <button className="wo-btn" onClick={() => complete("idea", 5)}>I thought about it · +5</button>}
      </Step>

      <Step n={2} title={`Build today's KPI tree: ${company}`} done={done.includes("kpi")}>
        <p>{oneLiner}</p>
        <Link className="wo-btn as-link" href={`/kpi/${slug}`}>{done.includes("kpi") ? "Play again" : "Build the tree →"}</Link>
      </Step>

      <Step n={3} title={`5 flashcards on ${company}`} done={done.includes("cards")}>
        {cards.length ? <MiniDeck cards={cards} slug={slug} onDone={() => complete("cards", 15)} finished={done.includes("cards")} /> : <p>No cards today.</p>}
      </Step>

      <Step n={4} title="One interview question" done={done.includes("question")}>
        {question ? <Question q={question} company={company} slug={slug} onDone={() => complete("question", 20)} finished={done.includes("question")} /> : <p>No question today.</p>}
      </Step>

      {allDone && (
        <div className="wo-done">
          <b>🎉 Workout complete. +{BONUS} bonus points.</b>
          <ShareBar p={{ k: "streak", s: String(s.streak) }} label="Share your streak" />
          <p>Come back tomorrow to keep your streak. Want more today? Do today&rsquo;s step on your <Link href="/path">30-day path</Link>, or <Link href="/rca/random">solve a metric drop</Link>.</p>
        </div>
      )}
      <div className="wo-extras">
        <Reminder />
        <p className="hint">Using another phone or laptop too? <Link href="/my#sync">Back up your streak and sync it</Link>.</p>
      </div>
    </div>
  );
}

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
  return (
    <section className={`wo-step ${done ? "done" : ""}`}>
      <div className="wo-n" aria-hidden="true">{done ? "✓" : n}</div>
      <div className="wo-body">
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

function MiniDeck({ cards, slug, onDone, finished }: { cards: Card[]; slug: string; onDone: () => void; finished: boolean }) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [missed, setMissed] = useState(0);
  if (finished || i >= cards.length)
    return (
      <p className="wo-ok">
        ✓ Deck done{missed ? `. ${missed} card${missed > 1 ? "s" : ""} will come back for review tomorrow.` : ", all known!"}{" "}
        <Link href={`/cards/${slug}`}>See every card</Link>
      </p>
    );
  const c = cards[i];
  const next = (knew: boolean) => {
    if (!knew) {
      setMissed((m) => m + 1);
      addReview({ id: `card:${slug}:${c.front}`, q: c.front, a: c.back, why: c.note, from: `/cards/${slug}` });
    }
    setFlip(false);
    if (i + 1 >= cards.length) onDone();
    setI(i + 1);
  };
  return (
    <div className="wo-deck">
      <button className={`wo-card ${flip ? "flip" : ""}`} onClick={() => setFlip(!flip)} aria-label={flip ? "Show question" : "Show answer"}>
        <span className="wo-face front"><small>Card {i + 1} of {cards.length} · tap to flip</small>{c.front}</span>
        <span className="wo-face back"><small>Answer</small>{c.back}{c.note && <em>{c.note}</em>}</span>
      </button>
      {flip && (
        <div className="wo-grade">
          <button className="ghost" onClick={() => next(false)}>Didn&rsquo;t know</button>
          <button onClick={() => next(true)}>Knew it</button>
        </div>
      )}
    </div>
  );
}

function Question({ q, company, slug, onDone, finished }: { q: { question: string; hint: string }; company: string; slug: string; onDone: () => void; finished: boolean }) {
  const [notes, setNotes] = useState("");
  const [shown, setShown] = useState(finished);
  return (
    <div className="wo-q">
      <p className="wo-qtext">&ldquo;{q.question}&rdquo;</p>
      {!shown ? (
        <>
          <p className="hint">Think for 2 minutes. Write your answer in short points, as you would say it in an interview. Start by asking yourself who the user is and what the goal is.</p>
          <textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Your notes…" />
          <button className="wo-btn" onClick={() => { setShown(true); onDone(); }} disabled={notes.trim().length < 20}>
            Show how a strong candidate answers · +20
          </button>
          {notes.trim().length < 20 && <p className="hint">Write at least a line first. Thinking before peeking is the exercise.</p>}
        </>
      ) : (
        <>
          <div className="wo-model"><b>How a strong candidate approaches it</b><p>{q.hint}</p></div>
          <p className="hint">
            Want real feedback? <Link href={`/interview?company=${encodeURIComponent(company)}&q=${encodeURIComponent(q.question)}`}>Answer it in a mock interview</Link> or read the{" "}
            <Link href={`/t/${slug}`}>{company} teardown</Link>.
          </p>
        </>
      )}
    </div>
  );
}

function Review({ items: initial }: { items: { id: string; q: string; a: string; why?: string; from: string }[] }) {
  // Keep the list fixed while reviewing, so grading one doesn't shift the rest.
  const [items] = useState(initial);
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const r = items[i];
  if (!r) return <div className="wo-review done">✓ Reviews done for today.</div>;
  const grade = (knew: boolean) => {
    gradeReview(r.id, knew);
    if (knew) addXp(5);
    setShow(false);
    setI(i + 1);
  };
  return (
    <section className="wo-review">
      <div className="wo-review-k">🔁 Review: {items.length - i} thing{items.length - i > 1 ? "s" : ""} you got wrong before</div>
      <p className="wo-qtext">{r.q}</p>
      {!show ? (
        <button className="wo-btn" onClick={() => setShow(true)}>Show answer</button>
      ) : (
        <>
          <p><b>{r.a}</b></p>
          {r.why && <p className="hint">{r.why}</p>}
          <div className="wo-grade">
            <button className="ghost" onClick={() => grade(false)}>Still unsure</button>
            <button onClick={() => grade(true)}>Got it · +5</button>
          </div>
        </>
      )}
    </section>
  );
}
