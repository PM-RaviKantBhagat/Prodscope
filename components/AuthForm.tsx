"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LEGAL } from "@/lib/legal";
import { loadAccount } from "./useAccount";

type Mode = "signup" | "login" | "link";
const GOOGLE_ERRORS: Record<string, string> = {
  google: "Google sign-in didn't work this time. Please try again, or use your email.",
  "google-email": "Your Google account's email isn't verified, so we can't use it. Please sign up with email instead.",
};

function GoogleButton({ next, label }: { next: string; label: string }) {
  return (
    <a className="af-google" href={`/api/auth/google/start?next=${encodeURIComponent(next)}`}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      {label}
    </a>
  );
}

/** Sign up (name, email, password, optional phone), sign in with a password, or get a one-time link. Plus Google. */
export default function AuthForm({ mode: start, google }: { mode: "signup" | "login"; google: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const next = params.get("next") ?? "/cases";
  const [mode, setMode] = useState<Mode>(start);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(GOOGLE_ERRORS[params.get("e") ?? ""] ?? "");
  const [field, setField] = useState("");
  const [sent, setSent] = useState<{ email: string; message: string; devLink?: string } | null>(null);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setField("");
    try {
      const apiMode = mode === "login" ? "password" : mode === "link" ? "login" : "signup";
      const res = await fetch("/api/auth/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: apiMode, name, email, password, phone, consent, next }) });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error ?? "Something went wrong. Please try again.");
        setField(j.field ?? (/name/i.test(j.error) ? "name" : /phone/i.test(j.error) ? "phone" : /password/i.test(j.error) ? "password" : /email/i.test(j.error) ? "email" : /18/.test(j.error) ? "consent" : ""));
        return;
      }
      if (j.signedIn) {
        await loadAccount(true);
        router.replace(j.next ?? next);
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
    <div className="dr-card af">
      {google && mode !== "link" && (
        <>
          <GoogleButton next={next} label={signup ? "Sign up with Google" : "Continue with Google"} />
          <div className="af-or"><span>or {signup ? "sign up" : "sign in"} with email</span></div>
        </>
      )}
      <form className="af" onSubmit={submit} noValidate>
        {mode === "link" && <p className="hint af-note">Forgot your password? Enter your email and we&rsquo;ll send a one-time sign-in link. Once in, you can set a new password in Progress.</p>}
        {signup && (
          <label className="af-f">
            <span>Your name</span>
            <input name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required aria-invalid={field === "name"} />
          </label>
        )}
        <label className="af-f">
          <span>Email</span>
          <input name="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} required aria-invalid={field === "email"} />
          {signup && <small>We&rsquo;ll send a link to confirm it.</small>}
        </label>
        {mode !== "link" && (
          <label className="af-f">
            <span className="af-row">Password {!signup && <button type="button" className="link af-forgot" onClick={() => { setMode("link"); setError(""); }}>Forgot password?</button>}</span>
            <span className="af-pw">
              <input name="password" type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} maxLength={128} required aria-invalid={field === "password"} />
              <button type="button" className="af-eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
            </span>
            {signup && <small>At least 8 characters. A short phrase is easy to remember and hard to guess.</small>}
          </label>
        )}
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
        <button className="kg-next" type="submit" disabled={busy}>
          {busy ? "One moment…" : signup ? "Create my free account" : mode === "login" ? "Sign in" : "Email me a sign-in link"}
        </button>
      </form>
      {google && mode !== "link" && <p className="hint af-small">By continuing with Google you confirm you&rsquo;re {LEGAL.minAge}+ and agree to the <Link href="/privacy">privacy policy</Link> and <Link href="/terms">terms</Link>.</p>}
      <p className="hint af-switch">
        {signup ? (
          <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></>
        ) : mode === "link" ? (
          <button className="link" onClick={() => { setMode("login"); setError(""); }}>← Back to sign in with password</button>
        ) : (
          <>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create a free account</Link></>
        )}
      </p>
    </div>
  );
}
