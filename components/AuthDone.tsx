"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CONSENT_KEY, CONSENT_VERSION } from "@/lib/legal";
import { celebrate } from "./celebrate";
import { loadAccount } from "./useAccount";

/** After Google sign-in: load the account, record consent given on the sign-in screen, then continue. */
export default function AuthDone() {
  const p = useSearchParams();
  const router = useRouter();
  const [name, setName] = useState("");
  const isNew = p.get("new") === "1";
  const raw = p.get("next") ?? "/cases";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/cases";
  useEffect(() => {
    try {
      if (!localStorage.getItem(CONSENT_KEY)) localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: CONSENT_VERSION, at: new Date().toISOString(), adult: true, via: "google" }));
    } catch {}
    loadAccount(true).then((a) => {
      setName(a.user?.name.split(" ")[0] ?? "");
      if (isNew) celebrate({ emoji: "🎉", count: 60 });
      setTimeout(() => router.replace(next), isNew ? 2200 : 900);
    });
  }, [isNew, next, router]);
  return (
    <div className="dr-card af-sent" role="status">
      <div className="af-sent-i" aria-hidden="true">{isNew ? "🎉" : "👋"}</div>
      <h2>{isNew ? `Welcome${name ? `, ${name}` : ""}! Your account is ready.` : `You're signed in${name ? `, ${name}` : ""}.`}</h2>
      <p>Your progress now saves to your account automatically.</p>
      <Link className="kg-next as-link" href={next}>Continue →</Link>
    </div>
  );
}
