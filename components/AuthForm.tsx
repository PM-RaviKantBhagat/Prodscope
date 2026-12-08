"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LEGAL } from "@/lib/legal";

/** Sign up (name, email, optional phone) or sign in (email). Both send a one-time link by email; no passwords. */
export default function AuthForm({ mode }: { mode: "signup" | "login" }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "/train";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [field, setField] = useState("");
  const [sent, setSent] = useState<{ email: string; message: string; devLink?: string } | null>(null);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setField("");
    try {
      const res = await fetch("/api/auth/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, name, email, phone, consent, next }) });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error ?? "Something went wrong. Please try again.");
        setField(/name/i.test(j.error) ? "name" : /phone/i.test(j.error) ? "phone" : /email/i.test(j.error) ? "email" : /18/.test(j.error) ? "consent" : "");
        return;
      }
      setSent({ email: j.email, message: j.message, devLink: j.devLink });
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="dr-card af-sent" role="status">
        <div className="af-sent-i" aria-hidden="true">📬</div>
        <h2>Check your email</h2>
        <p>{sent.message} We sent it to <b>{sent.email}</b>. The link works once and expires in 30 minutes.</p>
        <p className="hint">Not there? Check spam or promotions, or <button className="link" onClick={() => setSent(null)}>try again</button>.</p>
        {sent.devLink && <p className="hint">Test mode link: <a href={sent.devLink}>open</a></p>}
      </div>
    );
  }

  return (
    <form className="dr-card af" onSubmit={submit} noValidate>
      {signup && (
        <label className="af-f">
          <span>Your name</span>
          <input name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required aria-invalid={field === "name"} />
        </label>
      )}
      <label className="af-f">
        <span>Email</span>
        <input name="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} required aria-invalid={field === "email"} />
        {signup && <small>We&rsquo;ll send a link to confirm it. No password needed, ever.</small>}
      </label>
      {signup && (
        <label className="af-f">
          <span>Phone <em>(optional)</em></span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} placeholder="+91 98765 43210" aria-invalid={field === "phone"} />
          <small>Only to reach you about your account if email fails. Never shared, never used for marketing.</small>
        </label>
      )}
      {signup && (
        <label className={`cg-age ${field === "consent" ? "err" : ""}`}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I&rsquo;m {LEGAL.minAge} or older and agree to the <Link href="/privacy" target="_blank">privacy policy</Link> and <Link href="/terms" target="_blank">terms</Link>. Prodscope stores my name, email and phone (if given) to run my account.</span>
        </label>
      )}
      {error && <div className="error" role="alert">{error}</div>}
      <button className="kg-next" type="submit" disabled={busy}>{busy ? "Sending…" : signup ? "Create my free account" : "Email me a sign-in link"}</button>
      <p className="hint af-switch">
        {signup ? <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></> : <>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create a free account</Link></>}
      </p>
    </form>
  );
}
