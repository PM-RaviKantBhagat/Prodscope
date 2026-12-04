"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { StepFeedback } from "@/lib/ai";
import { basicBySlug } from "@/lib/basics";
import { drillPrompt } from "@/lib/drills";
import { LEVELS, MOVES, masteryOf, type Move } from "@/lib/moves";
import BasicCard from "./BasicCard";
import { celebrate, celebrateAt } from "./celebrate";
import StepFeedbackView from "./StepFeedbackView";
import VoiceInput from "./VoiceInput";
import { bumpCombo, checkRep, sessionInfo, words } from "./trainApi";
import { addRep, addReview, useLearn } from "./useLearn";

type P = { slug: string; company: string };
const pick = (list: P[], not?: string) => {
  const pool = list.filter((p) => p.slug !== not);
  return pool[Math.floor(Math.random() * pool.length)] ?? list[0];
};

/** Endless reps of one thinking move, each on a different real product. */
export default function DrillRunner({ move, products }: { move: Move; products: P[] }) {
  const s = useLearn();
  const [product, setProduct] = useState<P | null>(null);
  const [seed, setSeed] = useState(0);
  const [answer, setAnswer] = useState("");
  const [f, setF] = useState<(StepFeedback & { answer: string; tries: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState({ combo: 0, reps: 0 });
  const [toast, setToast] = useState("");

  useEffect(() => {
    setProduct(pick(products));
    setSeed(Math.floor(Math.random() * 1000));
    setSession(sessionInfo());
  }, [products]);

  const m = useMemo(() => masteryOf(s.reps, move.id), [s.reps, move.id]);
  if (!s.ready || !product) return <div className="kg-loading">Picking a product…</div>;
  const prompt = drillPrompt(move.id, product.company, seed);

  async function check() {
    setBusy(true);
    setError("");
    const tries = (f?.tries ?? 0) + 1;
    try {
      const fb = await checkRep({ action: "drill", move: move.id, product: product!.slug, seed, background: s.background || "general", answer, attempt: tries });
      setF({ ...fb, answer: answer.trim(), tries });
      setSession(bumpCombo(fb.score >= 4));
      if (fb.score >= 4) setTimeout(() => celebrateAt(document.querySelector(".sf-score"), fb.score === 5 ? "⭐" : undefined, fb.score === 5 ? 44 : 28), 80);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function nextRep() {
    if (f) {
      const before = masteryOf(s.reps, move.id).level;
      const after = masteryOf(addRep(move.id, f.score, `drill:${move.id}:${product!.slug}`).reps, move.id).level;
      if (f.score < 4) addReview({ id: `drill:${move.id}:${product!.slug}`, q: prompt, a: f.model.join(" "), why: f.missing, from: `/drills/${move.id}` });
      setToast(after > before ? `Level up! ${move.icon} ${LEVELS[after].name}` : f.score >= 4 ? "+10 XP" : f.score === 3 ? "+6 XP" : "+3 XP");
      setTimeout(() => setToast(""), after > before ? 2400 : 1500);
      if (after > before) celebrate({ emoji: move.icon, count: 50 });
    }
    setProduct(pick(products, product!.slug));
    setSeed(Math.floor(Math.random() * 1000));
    setAnswer("");
    setF(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const fresh = !f || answer.trim() !== f.answer;
  const other = MOVES.filter((x) => x.id !== move.id);

  return (
    <div className="cr">
      {toast && <div className={`cr-toast ${toast.startsWith("Level") ? "lvl" : ""}`}>{toast}</div>}
      <div className="cr-head">
        <Link href="/drills" className="kg-back">← All drills</Link>
        <span className="dr-meta">This session: {session.reps} reps{session.combo >= 2 ? ` · 🔥 ${session.combo} in a row` : ""}</span>
      </div>
      <h1 className="dr-title">{move.icon} {move.name}</h1>
      <div className="dm-level">
        <span>Level: <b>{LEVELS[m.level].name}</b></span>
        <span className="pg-pat-bar"><i style={{ width: `${m.progress * 100}%` }} /></span>
        <small>{m.level < 3 ? `Next: ${LEVELS[m.level + 1].name} (${LEVELS[m.level + 1].need})` : "Top level. Keep it sharp."}</small>
      </div>

      <section className="dr-card cr-step">
        <div className="cr-step-h">
          <span className="cr-move">Product: <Link href={`/t/${product.slug}`} target="_blank">{product.company}</Link></span>
          {!f && <button className="link" onClick={nextRep} disabled={busy}>Skip: another product ↻</button>}
        </div>
        <p className="dr-ask">{prompt}</p>
        <p className="hint">{move.short}</p>
        <VoiceInput value={answer} onChange={setAnswer} rows={5} context={`${product.company}. ${prompt}`} placeholder="Tap the mic and think out loud, or type." disabled={busy} />
        {error && <div className="error">{error}</div>}
        {fresh && (
          <button className="kg-next" onClick={check} disabled={busy || words(answer) < 8}>{busy ? "The coach is reading (10–30 sec)…" : f ? "Check again →" : "Check my answer →"}</button>
        )}
        {f && !fresh && (
          <>
            <StepFeedbackView f={f} background={s.background} />
            <details className="cr-strong" open={f.score >= 4 || f.tries >= 2}>
              <summary>How a strong candidate would answer</summary>
              <ul>{f.model.map((x) => <li key={x}>{x}</li>)}</ul>
            </details>
            {f.score < 4 && f.tries < 2 && <p className="hint">Edit your answer to fix the gap and check again, or move on.</p>}
            <button className="kg-next" onClick={nextRep}>Next rep: new product →</button>
          </>
        )}
      </section>

      <details className="dm-basics">
        <summary>The basics behind this move</summary>
        {move.basics.map((b) => basicBySlug(b)).filter(Boolean).map((b) => <BasicCard key={b!.slug} basic={b!} background={s.background} />)}
      </details>

      <div className="dm-other">
        <span>Switch move:</span>
        {other.map((x) => <Link key={x.id} href={`/drills/${x.id}`}>{x.icon} {x.name}</Link>)}
      </div>
    </div>
  );
}
