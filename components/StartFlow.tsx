"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Assessment } from "@/lib/ai";
import { ASSESS_SETS } from "@/lib/assess";
import { BACKGROUNDS } from "@/lib/curriculum";
import SkillBars from "./SkillBars";
import VoiceInput from "./VoiceInput";
import { saveAssessment, setBackground, startPath, useLearn } from "./useLearn";

const KEY_STORAGE = "teardown.apiKey";

/** Onboarding: your background, then three spoken questions graded on six skills. Also used on day 30. */
export default function StartFlow({ kind = "baseline" }: { kind?: "baseline" | "final" }) {
  const s = useLearn();
  const router = useRouter();
  const qs = ASSESS_SETS[kind];
  const [step, setStep] = useState(kind === "final" ? 1 : 0);
  const [bg, setBg] = useState("");
  const [answers, setAnswers] = useState<string[]>(qs.map(() => ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Assessment | null>(null);

  const chosen = bg || s.background;

  async function grade() {
    setBusy(true);
    setError("");
    try {
      let apiKey = "";
      try {
        apiKey = localStorage.getItem(KEY_STORAGE) ?? "";
      } catch {}
      const qa = qs.map((x, i) => ({ q: x.q, a: answers[i] })).filter((x) => x.a.trim());
      const res = await fetch("/api/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "assess", background: chosen, qa, apiKey: apiKey || undefined }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't grade that. Try again.");
      const a = data.assessment as Assessment;
      saveAssessment(kind, { at: new Date().toISOString(), ...a, answers });
      setResult(a);
      setStep(qs.length + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (step === 0) {
    return (
      <div className="sf">
        <div className="eyebrow">Let&rsquo;s set you up · 1 of 2</div>
        <h1>Where are you coming from?</h1>
        <p className="lede">Every idea in the path starts from your own world, so it feels familiar before it feels new.</p>
        <div className="sf-bgs">
          {BACKGROUNDS.map((b) => (
            <button key={b.id} className={`sf-bg ${chosen === b.id ? "on" : ""}`} onClick={() => setBg(b.id)} aria-pressed={chosen === b.id}>
              <span aria-hidden="true">{b.icon}</span>
              {b.label}
            </button>
          ))}
        </div>
        <button className="kg-next" disabled={!chosen} onClick={() => { setBackground(chosen); setStep(1); }}>Next: a 5-minute starting check →</button>
      </div>
    );
  }

  if (step <= qs.length) {
    const i = step - 1;
    const q = qs[i];
    return (
      <div className="sf">
        <div className="eyebrow">{kind === "final" ? "Graduation check" : "Starting check · 2 of 2"} · question {step} of {qs.length}</div>
        <h1 className="sf-q">{q.q}</h1>
        <p className="hint">Answer out loud for about a minute, as you would in an interview. There are no wrong answers: this just shows where you start{kind === "final" ? " and how far you've come" : ""}.</p>
        <VoiceInput key={i} value={answers[i]} onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))} rows={6} context={q.q} placeholder="Tap the mic and think out loud, or type." disabled={busy} />
        {error && <div className="error">{error}</div>}
        <div className="sf-nav">
          {i > 0 && <button className="ghost" onClick={() => setStep(step - 1)} disabled={busy}>← Back</button>}
          {i < qs.length - 1 ? (
            <button onClick={() => setStep(step + 1)} disabled={answers[i].trim().split(/\s+/).length < 5}>Next question →</button>
          ) : (
            <button onClick={grade} disabled={busy || answers.every((a) => a.trim().split(/\s+/).length < 5)}>{busy ? "Grading your answers…" : "See my starting point →"}</button>
          )}
          {i < qs.length - 1 && <button className="link" onClick={() => setStep(step + 1)}>Skip</button>}
        </div>
        {kind === "baseline" && step === 1 && (
          <p className="hint">Prefer to skip the check? <Link href="/cases" onClick={() => startPath()}>Go straight to training</Link>. You can take it later.</p>
        )}
      </div>
    );
  }

  return (
    <div className="sf">
      <div className="eyebrow">{kind === "final" ? "Your graduation result" : "Your starting point"}</div>
      <h1>{kind === "final" ? "Look how far you've come." : "Here's where you start."}</h1>
      {result && (
        <>
          <p className="lede">{result.summary}</p>
          <SkillBars now={result.skills} before={kind === "final" ? s.assess.baseline?.skills : undefined} />
          {result.strengths.length > 0 && (
            <div className="iv-box good"><b>Strengths you already bring</b><ul>{result.strengths.map((x) => <li key={x}>{x}</li>)}</ul></div>
          )}
          <div className="ks-line"><div className="ks-k">Your first focus</div><p>{result.focus}</p></div>
        </>
      )}
      <button
        className="kg-next"
        onClick={() => {
          startPath();
          router.push(kind === "final" ? "/my" : "/cases");
        }}
      >
        {kind === "final" ? "See your full progress →" : "Start day 1 →"}
      </button>
    </div>
  );
}
