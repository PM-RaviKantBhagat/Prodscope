"use client";

import { useEffect, useState } from "react";
import { createCode, forget, getCode, syncNow } from "@/lib/sync";

/** Lets a learner move their progress to another phone or laptop with a private code. No account needed. */
export default function SyncPanel() {
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => setCode(getCode()), []);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg("");
    try {
      await fn();
      setCode(getCode());
      setMsg(ok);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sync card" id="sync">
      <h2>Use Prodscope on more than one device</h2>
      {code ? (
        <>
          <p>Your progress is backed up and syncs automatically on every device that uses this code:</p>
          <div className="sync-code">{code}</div>
          <p className="hint">Keep it private, like a password: anyone with it can see and change your progress. Write it down or save it in your notes.</p>
          <div className="hub-go">
            <button onClick={() => run(() => syncNow(), "Synced.")} disabled={busy}>Sync now</button>
            <button className="ghost" onClick={() => navigator.clipboard?.writeText(code).then(() => setMsg("Copied."))}>Copy code</button>
            <button className="link" onClick={() => { forget(); setCode(""); setMsg("This device stopped syncing. Your progress here stays."); }}>Stop syncing on this device</button>
          </div>
        </>
      ) : (
        <>
          <p>Right now your streak, points and progress live only in this browser. Get a private code to back them up and use them on your phone and laptop. No sign-up, no email.</p>
          <div className="hub-go">
            <button onClick={() => run(createCode, "Done. Your code is above.")} disabled={busy}>Back up and get my code</button>
          </div>
          <div className="sync-join">
            <label htmlFor="sync-in">Already have a code from another device?</label>
            <div className="sync-row">
              <input id="sync-in" value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder="ABCD-EFGH-JKLM" />
              <button onClick={() => run(() => syncNow(input.trim()), "Progress combined from both devices.")} disabled={busy || input.replace(/[^A-Z0-9]/gi, "").length < 12}>Use code</button>
            </div>
          </div>
        </>
      )}
      {msg && <p className="sync-msg" role="status">{msg}</p>}
    </section>
  );
}
