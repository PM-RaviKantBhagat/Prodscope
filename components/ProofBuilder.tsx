"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CASES } from "@/lib/cases";
import { BACKGROUNDS } from "@/lib/curriculum";
import { LEVELS, MOVES, masteryOf, moveById } from "@/lib/moves";
import type { ProofData } from "@/lib/proof";
import ProofView from "./ProofView";
import { useLearn } from "./useLearn";

const PKEY = "prodscope.proof";

/** Build and publish a public page that shows how you think. Nothing is public until you press publish. */
export default function ProofBuilder() {
  const s = useLearn();
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [pub, setPub] = useState<{ id: string; token: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(PKEY) || "null");
      if (v) {
        setName(v.name ?? "");
        setHeadline(v.headline ?? "");
        setPicked(v.picked ?? []);
        if (v.id) setPub({ id: v.id, token: v.token });
      }
    } catch {}
  }, []);

  const candidates = useMemo(
    () =>
      CASES.flatMap((c) =>
        c.steps
          .map((st) => ({ key: `${c.slug}:${st.id}`, c, st, r: s.cases[c.slug]?.steps[st.id] }))
          .filter((x) => x.r && x.r.score >= 3 && x.r.answer),
      ).sort((a, b) => (b.r!.score - a.r!.score)),
    [s.cases],
  );

  if (!s.ready) return null;

  const data: ProofData = {
    name: name.trim().slice(0, 60),
    headline: headline.trim().slice(0, 160),
    background: BACKGROUNDS.find((b) => b.id === s.background)?.label ?? "",
    moves: MOVES.map((m) => {
      const x = masteryOf(s.reps, m.id);
      return { id: m.id, name: m.name, icon: m.icon, level: x.level, levelName: LEVELS[x.level].name, reps: x.reps, avg: x.avg };
    }),
    cases: CASES.filter((c) => s.cases[c.slug]?.done).map((c) => ({ title: c.title, company: c.company, score: s.cases[c.slug].best ?? 0 })),
    answers: candidates
      .filter((x) => picked.includes(x.key))
      .slice(0, 3)
      .map((x) => ({ case: `${x.c.company}: ${x.c.title}`, prompt: x.st.prompt, move: moveById(x.st.move)!.name, answer: x.r!.answer.slice(0, 1500), score: x.r!.score })),
    totals: { reps: s.reps.length, cases: CASES.filter((c) => s.cases[c.slug]?.done).length, days: Object.keys(s.days).length, streak: s.streak },
    updatedAt: new Date().toISOString(),
  };

  function remember(extra: object = {}) {
    try {
      localStorage.setItem(PKEY, JSON.stringify({ name, headline, picked, ...(pub ?? {}), ...extra }));
    } catch {}
  }

  async function publish() {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/proof", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...(pub ?? {}), data }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Couldn't publish.");
      setPub({ id: j.id, token: j.token });
      remember({ id: j.id, token: j.token });
      setMsg(pub ? "Updated." : "Published! Share the link below.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function unpublish() {
    if (!pub || !window.confirm("Delete your public proof page? The link will stop working.")) return;
    setBusy(true);
    try {
      const res = await fetch("/api/proof", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "delete", id: pub.id, token: pub.token }) });
      if (!res.ok) throw new Error("Couldn't delete it. Try again.");
      setPub(null);
      try {
        localStorage.setItem(PKEY, JSON.stringify({ name, headline, picked }));
      } catch {}
      setMsg("Your public page is deleted.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const url = pub ? `${typeof window !== "undefined" ? window.location.origin : ""}/p/${pub.id}` : "";
  const enough = s.reps.length >= 3;

  return (
    <div className="pb">
      <section className="dr-card">
        <p>Certificates say you attended. This page shows how you think: your level on nine thinking moves, the cases you solved, and up to three answers in your own words, scored by the coach. Put the link on your resume and LinkedIn.</p>
        {!enough && <p className="hint">Do a few reps first (a case or some drills) so there&rsquo;s something to show. <Link href="/cases">Start a case →</Link></p>}
        <label className="pb-f">Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ravi Kant Bhagat" maxLength={60} /></label>
        <label className="pb-f">One line about you<input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Hotel operations to product: 6 years running guest experience" maxLength={160} /></label>
        <div className="dr-k">Pick up to 3 answers to show</div>
        {candidates.length === 0 ? (
          <p className="hint">Answers you score 3 or more on in cases will appear here.</p>
        ) : (
          <ul className="pb-pick">
            {candidates.slice(0, 12).map((x) => (
              <li key={x.key}>
                <label>
                  <input
                    type="checkbox"
                    checked={picked.includes(x.key)}
                    disabled={!picked.includes(x.key) && picked.length >= 3}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, x.key] : picked.filter((k) => k !== x.key))}
                  />
                  <span><b>{x.r!.score}/5</b> {x.c.company}: {x.st.prompt}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <label className="cg-age"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I understand this page will be public to anyone with the link. It only contains my own work and no one else&rsquo;s personal or confidential information.</label>
        <button className="kg-next" onClick={publish} disabled={busy || !name.trim() || !enough || !agree}>{busy ? "Publishing…" : pub ? "Update my public page" : "Publish my proof page"}</button>
        {msg && <p className="hint">{msg}</p>}
        {pub && (
          <div className="pb-link">
            <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
            <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(url).then(() => setMsg("Link copied."))}>Copy</button>
            <Link className="btn ghost" href={`/p/${pub.id}`} target="_blank">Open</Link>
            <button className="btn ghost danger" onClick={unpublish} disabled={busy}>Delete page</button>
          </div>
        )}
        <p className="hint">Only what you see in the preview is published. Your sync code and settings never are.</p>
      </section>
      <div className="dr-k">Preview</div>
      <div className="pb-prev"><ProofView p={data} /></div>
    </div>
  );
}
