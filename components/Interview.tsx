"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { InterviewScore, Turn } from "@/lib/ai";
import { addReview, addXp } from "./useLearn";
import ShareBar from "./ShareBar";
import VoiceInput from "./VoiceInput";

type Mode = "design" | "metrics" | "rca" | "guesstimate" | "story";
const MODES: { id: Mode; icon: string; name: string; about: string }[] = [
  { id: "design", icon: "🧩", name: "Product design", about: "Improve or design a product for a user group" },
  { id: "metrics", icon: "📈", name: "Metrics", about: "Define success, a north star and what to track" },
  { id: "rca", icon: "🚨", name: "Metric drop", about: "A number fell. Ask questions, find out why" },
  { id: "guesstimate", icon: "🧮", name: "Guesstimate", about: "Estimate a number with a clear formula" },
  { id: "story", icon: "🗣️", name: "Your PM story", about: "Tell me about yourself, why PM, one past project" },
];
const BACKGROUNDS = ["Hotels and hospitality", "Sales or business development", "Operations", "Customer success or support", "Marketing", "Engineering or IT services", "Analytics or consulting", "Design", "Student or fresher", "Other"];
const KEY_STORAGE = "teardown.apiKey";
const BG_STORAGE = "prodscope.background";
const TIPS: Record<Mode, string> = {
  design: "Before any idea: say who the user is, which problem matters most, and what goal you're moving.",
  metrics: "Pick one number that shows users getting value, then the 3-4 numbers that drive it, then one guardrail.",
  rca: "Ask before you guess: is the data right? When and where did it start? Which part of the metric moved?",
  guesstimate: "Say the formula first (people × share × how often), then fill in numbers out loud, then sanity-check.",
  story: "Use real numbers from your old job. Situation, task, what you did, result, what you learned.",
};

type Product = { slug: string; company: string };

export default function Interview({ products, initialCompany, initialQ, initialMode }: { products: Product[]; initialCompany?: string; initialQ?: string; initialMode?: string }) {
  const [mode, setMode] = useState<Mode>(() => (MODES.some((m) => m.id === initialMode) ? (initialMode as Mode) : "design"));
  const [slug, setSlug] = useState(() => products.find((p) => p.company === initialCompany)?.slug ?? "");
  const [background, setBackground] = useState("");
  const [seed] = useState(initialQ ?? "");
  const [started, setStarted] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needKey, setNeedKey] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [score, setScore] = useState<InterviewScore | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [speak, setSpeak] = useState(true);
  const [listenNext, setListenNext] = useState(0);
  const [now, setNow] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setBackground(localStorage.getItem(BG_STORAGE) ?? "");
      setApiKey(localStorage.getItem(KEY_STORAGE) ?? "");
    } catch {}
  }, []);
  useEffect(() => {
    if (!started || score) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [started, score]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  // Read the interviewer's latest line aloud, like a real call.
  useEffect(() => {
    const last = turns[turns.length - 1];
    if (!speak || !last || last.role !== "interviewer" || typeof window === "undefined" || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(last.text);
    const voices = window.speechSynthesis.getVoices();
    u.voice = voices.find((v) => v.lang === "en-IN") ?? voices.find((v) => v.lang.startsWith("en")) ?? null;
    u.rate = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return () => window.speechSynthesis.cancel();
  }, [turns, speak]);

  const company = products.find((p) => p.slug === slug)?.company ?? "";
  const answers = turns.filter((t) => t.role === "candidate").length;
  const secs = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;

  async function call(action: "turn" | "score", transcript: Turn[]) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, mode, slug, company, background, seed, transcript, caseNotes: notes, apiKey: apiKey || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        if (data.code === "quota" || data.code === "bad_key") setNeedKey(true);
        return null;
      }
      return data;
    } catch {
      setError("Network problem. Try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    try {
      localStorage.setItem(BG_STORAGE, background);
    } catch {}
    setStarted(true);
    setStartedAt(Date.now());
    setNow(Date.now());
    const data = await call("turn", []);
    if (data) {
      setTurns([{ role: "interviewer", text: data.reply }]);
      setNotes(data.caseNotes ?? "");
    } else setStarted(false);
  }

  async function send() {
    const text = draft.trim();
    if (!text || busy) return;
    const next: Turn[] = [...turns, { role: "candidate", text }];
    setTurns(next);
    setDraft("");
    setListenNext((n) => n + 1);
    const data = await call("turn", next);
    if (data) {
      setTurns([...next, { role: "interviewer", text: data.reply }]);
      if (data.caseNotes) setNotes(data.caseNotes);
    }
  }

  async function finish() {
    const data = await call("score", turns);
    if (!data?.score) return;
    const s = data.score as InterviewScore;
    setScore(s);
    addXp(20 + s.overall * 6, `mock:${mode}`, s.overall);
    const weakest = [...s.rubric].sort((a, b) => a.score - b.score)[0];
    if (weakest && weakest.score <= 3)
      addReview({ id: `mock:${mode}:${weakest.skill}`, q: `Mock interview (${MODES.find((m) => m.id === mode)?.name}): how do you do better on "${weakest.skill}"?`, a: s.practiseNext, why: weakest.why, from: "/interview" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function saveKey(k: string) {
    setApiKey(k);
    try {
      if (k) localStorage.setItem(KEY_STORAGE, k);
    } catch {}
  }

  if (score) {
    return (
      <div className="iv-score">
        <div className="eyebrow">Your mock interview score</div>
        <div className="iv-overall">
          <b>{score.overall}<small>/5</small></b>
          <p>{score.verdict}</p>
        </div>
        <div className="iv-rubric">
          {score.rubric.map((r) => (
            <div key={r.skill} className="iv-skill">
              <div className="iv-skill-top"><span>{r.skill}</span><b>{r.score}/5</b></div>
              <div className="iv-bar"><i style={{ width: `${(r.score / 5) * 100}%` }} className={r.score >= 4 ? "good" : r.score === 3 ? "mid" : "low"} /></div>
              <small>{r.why}</small>
            </div>
          ))}
        </div>
        <div className="iv-cols">
          <div className="iv-box good"><b>What went well</b><ul>{score.strengths.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="iv-box fix"><b>Fix next time</b><ul>{score.fixes.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
        <div className="iv-box model"><b>{mode === "story" ? "Your story, in PM language" : "How a strong candidate would answer"}</b><ul>{score.modelAnswer.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <p className="iv-next">🎯 <b>Practise next:</b> {score.practiseNext}</p>
        <ShareBar p={{ k: "mock", c: MODES.find((m) => m.id === mode)?.name, s: String(score.overall) }} label="Share your score" />
        <details className="kg-path">
          <summary>Read the full transcript</summary>
          <div className="iv-chat static">{turns.map((t, i) => <div key={i} className={`iv-msg ${t.role}`}>{t.text}</div>)}</div>
        </details>
        <div className="hub-go">
          <button onClick={() => location.reload()}>Another interview</button>
          <Link className="btn ghost" href="/path">Back to your 30-day path</Link>
        </div>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="iv-setup">
        <div className="eyebrow">AI mock interview</div>
        <h1>Practise the real thing, out loud.</h1>
        <p className="lede">An AI interviewer asks a question out loud, you answer by speaking (or typing), it pushes back like a real one, and scores your thinking honestly on 6 skills interviewers look for. About 15 minutes.</p>
        <h2>1. Pick a round</h2>
        <div className="iv-modes">
          {MODES.map((m) => (
            <button key={m.id} className={`iv-mode ${mode === m.id ? "on" : ""}`} onClick={() => setMode(m.id)} aria-pressed={mode === m.id}>
              <span aria-hidden="true">{m.icon}</span>
              <b>{m.name}</b>
              <small>{m.about}</small>
            </button>
          ))}
        </div>
        {mode !== "story" && (
          <>
            <h2>2. Pick a product</h2>
            <select className="iv-select" value={slug} onChange={(e) => setSlug(e.target.value)}>
              <option value="">Let the interviewer choose</option>
              {products.map((p) => <option key={p.slug} value={p.slug}>{p.company}</option>)}
            </select>
          </>
        )}
        <h2>{mode === "story" ? "2" : "3"}. Your background</h2>
        <p className="hint">The interviewer adjusts to it, and the feedback shows how your past work maps to PM skills.</p>
        <select className="iv-select" value={background} onChange={(e) => setBackground(e.target.value)}>
          <option value="">Choose one</option>
          {BACKGROUNDS.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        {seed && <p className="iv-seed">Question: &ldquo;{seed}&rdquo;</p>}
        <div className="iv-tip">💡 {TIPS[mode]}</div>
        {error && <div className="error">{error}</div>}
        {needKey && <KeyBox apiKey={apiKey} onChange={saveKey} />}
        <button className="kg-next" onClick={start} disabled={busy}>{busy ? "Starting…" : "Start the interview →"}</button>
      </div>
    );
  }

  return (
    <div className="iv">
      <div className="iv-head">
        <span>{MODES.find((m) => m.id === mode)?.icon} {MODES.find((m) => m.id === mode)?.name}{company ? ` · ${company}` : ""}</span>
        <span className="iv-head-r">
          <button className={`iv-speak ${speak ? "on" : ""}`} onClick={() => { setSpeak(!speak); window.speechSynthesis?.cancel(); }} aria-pressed={speak} title="Read the interviewer's questions aloud">
            {speak ? "🔊 Voice on" : "🔇 Voice off"}
          </button>
          <span className={`iv-timer ${secs > 20 * 60 ? "over" : ""}`}>⏱ {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
        </span>
      </div>
      <div className="iv-tip small">💡 {TIPS[mode]}</div>
      <div className="iv-chat">
        {turns.map((t, i) => (
          <div key={i} className={`iv-msg ${t.role}`}>
            <small>{t.role === "interviewer" ? "Interviewer" : "You"}</small>
            {t.text}
          </div>
        ))}
        {busy && <div className="iv-msg interviewer typing"><small>Interviewer</small><span className="dots"><i /><i /><i /></span></div>}
        <div ref={endRef} />
      </div>
      {error && <div className="error">{error}</div>}
      {needKey && <KeyBox apiKey={apiKey} onChange={saveKey} />}
      <div className="iv-input">
        <VoiceInput
          key={listenNext}
          rows={4}
          value={draft}
          onChange={setDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
          }}
          placeholder="Tap the mic and answer out loud, like a real interview. Or type."
          disabled={busy}
        />
        <div className="iv-actions">
          <button onClick={send} disabled={busy || !draft.trim()}>Send</button>
          <button className="ghost" onClick={finish} disabled={busy || answers < 1}>{answers < 3 ? "End early & score" : "End & get my score"}</button>
        </div>
        <p className="hint">Aim for about a minute per answer. 3-6 answers gives the fairest score.</p>
      </div>
    </div>
  );
}

function KeyBox({ apiKey, onChange }: { apiKey: string; onChange: (k: string) => void }) {
  return (
    <div className="keybox">
      <b>Use your own free Gemini key</b>
      <span className="hint">
        Get one in a minute at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a>. It stays in this browser and is
        only used for your requests.
      </span>
      <input value={apiKey} onChange={(e) => onChange(e.target.value.trim())} placeholder="AIza..." aria-label="Gemini API key" />
    </div>
  );
}
