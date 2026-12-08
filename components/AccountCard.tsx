"use client";

import Link from "next/link";
import { useState } from "react";
import { clearAccount, loadAccount, useAccount } from "./useAccount";

/** Account details on the Progress page: who you're signed in as, edit phone or name, sign out. */
export default function AccountCard() {
  const { ready, user } = useAccount();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  if (!ready) return null;
  if (!user)
    return (
      <section className="pg-sec ac guest">
        <h2>Save your progress</h2>
        <p>Right now your progress lives only in this browser. Create a free account to keep it safe and use it on any device.</p>
        <div className="ac-btns">
          <Link className="kg-next as-link" href="/signup?next=/my">Create a free account</Link>
          <Link className="btn ghost" href="/login?next=/my">Sign in</Link>
        </div>
      </section>
    );

  async function save() {
    const r = await fetch("/api/auth/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, phone }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    await loadAccount(true);
    setEdit(false);
    setMsg("Saved.");
  }
  async function savePassword() {
    const r = await fetch("/api/auth/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    setPw("");
    setPwOpen(false);
    await loadAccount(true);
    setMsg("Password saved. You can now sign in with it.");
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    clearAccount();
    setMsg("You're signed out. Your progress stays on this device.");
  }

  return (
    <section className="pg-sec ac">
      <div className="ac-head">
        <span className="acct-av lg" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
        <div>
          <h2>{user.name}</h2>
          <p className="hint">{user.email} {user.verified ? "· ✓ confirmed" : ""}{user.phone ? ` · ${user.phone}` : ""}</p>
        </div>
      </div>
      <p className="hint">Your progress saves to your account automatically on every device you sign in on.</p>
      {user.isAdmin && <Link className="kg-next as-link" href="/admin">📊 Open your product dashboard</Link>}
      {edit ? (
        <div className="af">
          <label className="af-f"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" /></label>
          <label className="af-f"><span>Phone <em>(optional)</em></span><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} autoComplete="tel" /></label>
          <div className="ac-btns"><button className="btn" onClick={save}>Save changes</button><button className="btn ghost" onClick={() => setEdit(false)}>Cancel</button></div>
        </div>
      ) : (
        <div className="ac-btns">
          <button className="btn ghost" onClick={() => { setName(user.name); setPhone(user.phone); setEdit(true); }}>Edit details</button>
          <button className="btn ghost" onClick={() => setPwOpen(!pwOpen)}>{user.hasPassword ? "Change password" : "Set a password"}</button>
          <button className="btn ghost" onClick={logout}>Sign out</button>
        </div>
      )}
      {pwOpen && (
        <div className="af">
          <label className="af-f"><span>New password</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={128} /><small>At least 8 characters.</small></label>
          <div className="ac-btns"><button className="btn" onClick={savePassword}>Save password</button><button className="btn ghost" onClick={() => setPwOpen(false)}>Cancel</button></div>
        </div>
      )}
      {msg && <p className="hint" role="status">{msg}</p>}
    </section>
  );
}
