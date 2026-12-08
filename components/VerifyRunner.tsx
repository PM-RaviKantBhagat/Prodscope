"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { celebrate } from "./celebrate";
import { CONSENT_KEY, CONSENT_VERSION } from "@/lib/legal";
import { loadAccount } from "./useAccount";

/** Confirms the emailed link in the browser (so link scanners can't use it up), then signs the person in. */
export default function VerifyRunner() {
  const params = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<{ status: "busy" | "ok" | "error"; msg?: string; name?: string; isNew?: boolean }>({ status: "busy" });
  const ran = useRef(false);
  const next = params.get("next") ?? "/cases";

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    fetch("/api/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: params.get("t") }) })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        try {
          if (!localStorage.getItem(CONSENT_KEY)) localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: CONSENT_VERSION, at: new Date().toISOString(), adult: true }));
        } catch {}
        await loadAccount(true);
        setState({ status: "ok", name: j.name, isNew: j.isNew });
        if (j.isNew) celebrate({ emoji: "🎉", count: 60 });
        setTimeout(() => router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/cases"), 2200);
      })
      .catch(async (e) => {
        // A used link while already signed in isn't a problem: just carry on.
        const acc = await loadAccount(true).catch(() => null);
        if (acc?.user) {
          setState({ status: "ok", name: acc.user.name, isNew: false });
          setTimeout(() => router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/cases"), 1500);
          return;
        }
        setState({ status: "error", msg: (e as Error).message || "This link didn't work." });
      });
  }, [params, router, next]);

  if (state.status === "busy") return <div className="dr-card af-sent" role="status"><div className="af-sent-i" aria-hidden="true">⏳</div><h2>Signing you in…</h2></div>;
  if (state.status === "error")
    return (
      <div className="dr-card af-sent" role="alert">
        <div className="af-sent-i" aria-hidden="true">⚠️</div>
        <h2>That link didn&rsquo;t work</h2>
        <p>{state.msg}</p>
        <Link className="kg-next as-link" href="/login">Send me a new link</Link>
      </div>
    );
  return (
    <div className="dr-card af-sent" role="status">
      <div className="af-sent-i" aria-hidden="true">{state.isNew ? "🎉" : "👋"}</div>
      <h2>{state.isNew ? `Welcome, ${state.name?.split(" ")[0]}! Your email is confirmed.` : `You're signed in, ${state.name?.split(" ")[0]}.`}</h2>
      <p>Your progress now saves to your account automatically. Taking you to your training…</p>
      <Link className="kg-next as-link" href={next}>Continue →</Link>
    </div>
  );
}
