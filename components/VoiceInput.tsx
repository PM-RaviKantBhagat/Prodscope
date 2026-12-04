"use client";

import { useEffect, useRef, useState } from "react";

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

const LANG_KEY = "prodscope.voice.lang";
const KEY_STORAGE = "teardown.apiKey";
const LANGS = [
  { id: "en-IN", label: "English" },
  { id: "hi-IN", label: "हिंदी / Hinglish" },
];
const MAX_SECONDS = 120;

function getRecognizer(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Decode any recorded audio and re-encode it as 16 kHz mono WAV, which the AI accepts from every browser. */
async function toWavBase64(blob: Blob): Promise<string> {
  const Ctx = (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext) as typeof AudioContext;
  const ctx = new Ctx();
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  const rate = 16000;
  const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * rate), rate);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const out = await off.startRendering();
  ctx.close().catch(() => {});
  const pcm = out.getChannelData(0);
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/**
 * A text box you can speak into. While you talk, the browser shows your words live; when you stop,
 * the recording is sent to the AI for an accurate transcript (Indian English, Hinglish, product names),
 * which replaces the live text. If that fails, the live text stays. You can always edit.
 */
export default function VoiceInput({
  value,
  onChange,
  placeholder,
  rows = 4,
  disabled,
  onKeyDown,
  id,
  context = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  id?: string;
  /** The question being answered, so names and terms are spelled right. */
  context?: string;
}) {
  const [canLive, setCanLive] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [listening, setListening] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [interim, setInterim] = useState("");
  const [lang, setLang] = useState("en-IN");
  const [err, setErr] = useState("");
  const [secs, setSecs] = useState(0);
  const [rated, setRated] = useState<"" | "up" | "down" | "ask">("");
  const rec = useRef<Rec | null>(null);
  const media = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const wantOn = useRef(false);
  const base = useRef("");
  const finals = useRef("");
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    setCanLive(!!getRecognizer());
    setCanRecord(typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
    try {
      setLang(localStorage.getItem(LANG_KEY) || "en-IN");
    } catch {}
    return () => {
      wantOn.current = false;
      rec.current?.stop();
      media.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!listening) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [listening]);
  useEffect(() => {
    if (listening && secs >= MAX_SECONDS) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secs, listening]);

  function startLive() {
    const R = getRecognizer();
    if (!R) return;
    const r = new R();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals.current += res[0].transcript.trim() + " ";
        else live += res[0].transcript;
      }
      setInterim(live);
      onChange((base.current + finals.current).replace(/\s+/g, " ").trimStart());
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantOn.current = false;
        setErr("Microphone access was blocked. Allow it in your browser settings, or use your keyboard's mic button.");
      }
    };
    // Chrome stops after a pause; keep listening until the learner taps stop.
    r.onend = () => {
      setInterim("");
      if (wantOn.current) {
        try {
          r.start();
        } catch {}
      }
    };
    rec.current = r;
    try {
      r.start();
    } catch {}
  }

  async function start() {
    if (disabled) return;
    setErr("");
    setRated("");
    setSecs(0);
    base.current = valueRef.current ? valueRef.current.replace(/\s*$/, " ") : "";
    finals.current = "";
    wantOn.current = true;
    if (canRecord) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const m = new MediaRecorder(stream);
        chunks.current = [];
        m.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        m.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          cleanUp(new Blob(chunks.current, { type: m.mimeType || "audio/webm" }));
        };
        m.start();
        media.current = m;
      } catch {
        if (!canLive) {
          wantOn.current = false;
          setErr("Microphone access was blocked. Allow it in your browser settings, or use your keyboard's mic button.");
          return;
        }
      }
    }
    startLive();
    setListening(true);
  }

  function stop() {
    wantOn.current = false;
    rec.current?.stop();
    setListening(false);
    setInterim("");
    if (media.current && media.current.state !== "inactive") media.current.stop();
    media.current = null;
  }

  async function cleanUp(blob: Blob) {
    if (blob.size < 2000) return;
    setCleaning(true);
    try {
      const audio = await toWavBase64(blob);
      let apiKey = "";
      try {
        apiKey = localStorage.getItem(KEY_STORAGE) ?? "";
      } catch {}
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audio, mime: "audio/wav", context, language: lang, apiKey: apiKey || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.text) {
        onChange((base.current + data.text).replace(/\s+/g, " ").trimStart());
        setRated("ask");
      } else if (!finals.current) {
        setErr(data.error ?? "Couldn't turn that into text. Try again, or type.");
      } else setRated("ask");
    } catch {
      if (finals.current) setRated("ask");
    } finally {
      setCleaning(false);
    }
  }

  function rate(r: "up" | "down") {
    setRated(r);
    try {
      const k = "prodscope.voice.ratings";
      const v = JSON.parse(localStorage.getItem(k) || '{"up":0,"down":0}');
      v[r]++;
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
    fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path: "/voice", feature: r === "up" ? "Voice transcript right" : "Voice transcript wrong" }) }).catch(() => {});
  }

  function pickLang(l: string) {
    setLang(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  }

  const voice = canLive || canRecord;
  return (
    <div className={`vi ${listening ? "on" : ""}`}>
      <div className="vi-box">
        <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled || cleaning} onKeyDown={onKeyDown} />
        {listening && interim && <div className="vi-interim" aria-hidden="true">{interim}…</div>}
      </div>
      <div className="vi-bar">
        {voice ? (
          <>
            <button type="button" className={`vi-mic ${listening ? "on" : ""}`} onClick={listening ? stop : start} disabled={disabled || cleaning} aria-pressed={listening}>
              <span className="vi-dot" aria-hidden="true" />
              {cleaning ? "Making the text accurate…" : listening ? `Listening ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")} · tap to stop` : "🎙 Tap to speak"}
            </button>
            {!listening && !cleaning && (
              <select className="vi-lang" value={lang} onChange={(e) => pickLang(e.target.value)} aria-label="Speech language">
                {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            )}
          </>
        ) : (
          <span className="hint">Tip: use the 🎙 mic on your phone keyboard to speak instead of typing.</span>
        )}
      </div>
      {rated === "ask" && (
        <div className="vi-rate">
          Did we get your words right?
          <button type="button" className="ghost" onClick={() => rate("up")}>👍</button>
          <button type="button" className="ghost" onClick={() => rate("down")}>👎</button>
        </div>
      )}
      {rated === "down" && <p className="hint">Thanks. You can fix any word above before sending.</p>}
      {err && <p className="vi-err">{err}</p>}
      {listening && <p className="hint vi-note">Speech is processed by your browser&rsquo;s speech service and our AI to make the text accurate. Up to {MAX_SECONDS / 60} minutes per answer.</p>}
    </div>
  );
}
