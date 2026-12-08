"use client";

import Link from "next/link";
import { useState } from "react";
import { SYNC_CODE_KEY } from "@/lib/sync";

/** Delete everything Prodscope holds about you: this device, synced progress and your proof page. */
export default function DataControls() {
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function wipe() {
    setStep("busy");
    setError("");
    try {
      const code = localStorage.getItem(SYNC_CODE_KEY);
      const proof = JSON.parse(localStorage.getItem("prodscope.proof") || "null");
      // Delete the account (name, email, phone) and its saved progress, if signed in.
      const acc = await fetch("/api/auth/me", { method: "DELETE" });
      if (!acc.ok) throw new Error("Couldn't delete your account. Try again.");
      if (code) {
        const r = await fetch("/api/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "delete", code }) });
        if (!r.ok) throw new Error("Couldn't delete your synced progress. Try again.");
      }
      if (proof?.id) {
        const r = await fetch("/api/proof", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "delete", id: proof.id, token: proof.token }) });
        if (!r.ok) throw new Error("Couldn't delete your proof page. Try again.");
      }
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        if (k.startsWith("prodscope") || k.startsWith("teardown.")) keys.push(k);
      }
      keys.forEach((k) => localStorage.removeItem(k));
      sessionStorage.clear();
      setStep("done");
    } catch (e) {
      setError((e as Error).message);
      setStep("confirm");
    }
  }

  return (
    <section className="pg-sec">
      <h2>Your data</h2>
      <p className="hint">
        Your progress lives on this device. If you turned on sync or published a proof page, a copy is also on our server. Read the <Link href="/privacy">privacy policy</Link>.
      </p>
      {step === "done" ? (
        <p>✓ Everything is deleted: your account, this device, your synced progress and your proof page. <a href="/">Back to the start</a></p>
      ) : step === "idle" ? (
        <button className="btn ghost danger" onClick={() => setStep("confirm")}>Delete all my data</button>
      ) : (
        <div className="dc-confirm">
          <p><b>This can&rsquo;t be undone.</b> It deletes your account (name, email, phone), your progress, scores and settings on this device, your synced progress and your public proof page, and withdraws your consent.</p>
          {error && <div className="error">{error}</div>}
          <button className="btn danger" onClick={wipe} disabled={step === "busy"}>{step === "busy" ? "Deleting…" : "Yes, delete everything"}</button>{" "}
          <button className="btn ghost" onClick={() => setStep("idle")} disabled={step === "busy"}>Cancel</button>
        </div>
      )}
      <p className="hint">Other devices you synced keep their own copy until you delete it there too. For anything else, <Link href="/contact?type=privacy">contact us</Link>.</p>
    </section>
  );
}
