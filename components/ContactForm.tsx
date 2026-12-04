"use client";

import { useState } from "react";

const TYPES: [string, string][] = [
  ["privacy", "See what data you hold about me"],
  ["correct", "Correct my data"],
  ["delete", "Delete my data"],
  ["report", "Report a page or content"],
  ["grievance", "Raise a grievance"],
  ["other", "Something else"],
];

export default function ContactForm({ type: t0, page: p0 }: { type: string; page: string }) {
  const [type, setType] = useState(TYPES.some(([k]) => k === t0) ? t0 : "other");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(p0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function send() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, email, page, message }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Couldn't send. Try again.");
      setDone(j.ref);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className="dr-card"><p>✓ Received. Your reference is <b>{done}</b>. We&rsquo;ll reply to {email}.</p></div>;
  return (
    <div className="dr-card pb">
      <label className="pb-f">What is this about?
        <select value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </label>
      <label className="pb-f">Your email (so we can reply)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} /></label>
      {(type === "report" || page) && <label className="pb-f">Link to the page<input value={page} onChange={(e) => setPage(e.target.value)} maxLength={300} placeholder="e.g. /p/abc123" /></label>}
      <label className="pb-f">Details<textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={3000} placeholder={type === "delete" ? "Include your sync code or proof page link if you used them." : ""} /></label>
      {error && <div className="error">{error}</div>}
      <button className="kg-next" onClick={send} disabled={busy}>{busy ? "Sending…" : "Send"}</button>
      <p className="hint">We use your email only to reply, and keep the request as a compliance record.</p>
    </div>
  );
}
