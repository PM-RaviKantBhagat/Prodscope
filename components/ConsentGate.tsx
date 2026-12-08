"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CONSENT_KEY, CONSENT_VERSION, LEGAL } from "@/lib/legal";

/** Pages that process your answers or progress. They need consent before use. */
const GATED = ["/start", "/train", "/cases", "/drills", "/path", "/kpi", "/rca", "/interview", "/proof", "/my", "/graduate", "/play", "/learn", "/practice", "/build", "/today"];
const FREE = ["/privacy", "/terms", "/contact", "/p/", "/admin", "/signup", "/login", "/auth"];

export function hasConsent() {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY) || "null")?.v === CONSENT_VERSION;
  } catch {
    return false;
  }
}

/** Asks for consent (and age) once, before any practice. On read-only pages it's a small bar; on practice pages it blocks until answered. */
export default function ConsentGate() {
  const path = usePathname() ?? "/";
  const [need, setNeed] = useState(false);
  const [adult, setAdult] = useState(false);
  const blocking = GATED.some((g) => path === g || path.startsWith(`${g}/`));
  useEffect(() => {
    let later = false;
    try {
      later = sessionStorage.getItem("prodscope-consent-later") === "1";
    } catch {}
    setNeed(!hasConsent() && (blocking || !later));
  }, [path, blocking]);
  if (!need || FREE.some((f) => path.startsWith(f))) return null;

  function accept() {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: CONSENT_VERSION, at: new Date().toISOString(), adult: true }));
    } catch {}
    setNeed(false);
    window.dispatchEvent(new Event("prodscope-consent"));
  }

  return (
    <div className={`cg ${blocking ? "block" : ""}`} role="dialog" aria-modal={blocking} aria-labelledby="cg-h">
      <div className="cg-box">
        <b id="cg-h">Before you start</b>
        <p>
          Your progress stays on this device. When you ask the coach to check an answer, your text or voice is sent to Google&rsquo;s Gemini AI to create feedback.
          We count visits without storing your IP address. You can delete everything any time in Progress.{" "}
          <Link href="/privacy">Privacy policy</Link> · <Link href="/terms">Terms</Link>
        </p>
        <label className="cg-age"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> I&rsquo;m {LEGAL.minAge} or older and I agree to the privacy policy and terms.</label>
        <div className="cg-btns">
          <button className="btn" onClick={accept} disabled={!adult}>Agree and continue</button>
          {blocking ? (
            <Link className="btn ghost" href="/">Not now</Link>
          ) : (
            <button
              className="btn ghost"
              onClick={() => {
                try {
                  sessionStorage.setItem("prodscope-consent-later", "1");
                } catch {}
                setNeed(false);
              }}
            >
              Later
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
