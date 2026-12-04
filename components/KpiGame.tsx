"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KpiTree } from "@/lib/kpi/trees";
import KpiTree3D, { type NodeMeta } from "./KpiTree3D";

type Card = {
  id: string;
  text: string;
  ok: boolean;
  why: string;
  hint?: string;
  how?: string;
  /** Tree node this card fills when it is right. */
  node?: string;
};
type Round = { kind: "nsm" | "drivers" | "leaves"; title: string; prompt: string; need: number; cards: Card[]; driver?: number };
type Step = { round: number; text: string; ok: boolean };

const KEY = "prodscope.kpi.v1";

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function buildRounds(t: KpiTree): Round[] {
  const nsm = t.nsm.text;
  const rounds: Round[] = [
    {
      kind: "nsm",
      title: "Pick the north star",
      prompt: `Which one number best shows that ${t.company}'s users are getting value?`,
      need: 1,
      cards: shuffle([
        { id: "nsm", text: nsm, ok: true, why: t.nsm.why, how: "Everything else you build in this tree has to push this one number up.", node: "nsm" },
        ...t.nsmDecoys.map((d, i) => ({ id: `nd${i}`, text: d.text, ok: false, why: d.why, hint: d.hint })),
      ]),
    },
    {
      kind: "drivers",
      title: "Find the drivers",
      prompt: `Find the ${t.drivers.length} metrics that directly push "${nsm}" up.`,
      need: t.drivers.length,
      cards: shuffle([
        ...t.drivers.map((d, i) => ({ id: `d${i}`, text: d.text, ok: true, why: d.why, how: `When "${d.text}" rises, "${nsm}" rises with it.`, node: `d${i}` })),
        ...t.driverDecoys.map((d, i) => ({ id: `dd${i}`, text: d.text, ok: false, why: d.why, hint: d.hint })),
      ]),
    },
  ];
  t.drivers.forEach((d, i) => {
    const siblings = t.drivers.flatMap((o, oi) =>
      oi === i ? [] : o.children.map((c, ci) => ({ id: `s${oi}-${ci}`, text: c.text, ok: false, why: `This belongs under "${o.text}" instead. ${c.why}`, hint: t.siblingHint })),
    );
    rounds.push({
      kind: "leaves",
      driver: i,
      title: `Build the "${d.text}" branch`,
      prompt: `Which ${d.children.length} metrics move "${d.text}" most directly?`,
      need: d.children.length,
      cards: shuffle([
        ...d.children.map((c, ci) => ({ id: `l${i}-${ci}`, text: c.text, ok: true, why: c.why, how: `${c.text} → ${d.text} → ${nsm}`, node: `d${i}l${ci}` })),
        ...shuffle(siblings).slice(0, 4),
        ...shuffle(t.leafDecoys).slice(0, 3).map((x, xi) => ({ id: `ld${i}-${xi}`, text: x.text, ok: false, why: x.why, hint: x.hint })),
      ]),
    });
  });
  return rounds;
}

export default function KpiGame({ tree, next }: { tree: KpiTree; next: string }) {
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [r, setR] = useState(0);
  const [status, setStatus] = useState<Record<string, "right" | "wrong">>({});
  const [last, setLast] = useState<Card | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [meta, setMeta] = useState<Record<string, NodeMeta>>({});
  const [missesThisNode, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [secs, setSecs] = useState(0);
  const feedbackRef = useRef<HTMLDivElement>(null);

  // Shuffled on the client only, so every attempt is different and the server render stays stable.
  useEffect(() => setRounds(buildRounds(tree)), [tree]);

  const round = rounds?.[r];
  const found = round ? round.cards.filter((c) => c.ok && status[c.id] === "right").length : 0;
  const roundDone = !!round && found >= round.need;
  const wrong = steps.filter((s) => !s.ok).length;
  const nsmFound = status["nsm"] === "right";
  const driversFound = useMemo(() => tree.drivers.map((d, i) => ({ d, i, on: status[`d${i}`] === "right" })), [tree, status]);

  function tap(c: Card) {
    if (!round || roundDone || status[c.id]) return;
    setSteps((s) => [...s, { round: r, text: c.text, ok: c.ok }]);
    setLast(c);
    if (c.ok) {
      setStatus((s) => ({ ...s, [c.id]: "right" }));
      if (c.node) setMeta((m) => ({ ...m, [c.node!]: { step: Object.keys(m).length + 1, tries: missesThisNode + 1 } }));
      setMisses(0);
    } else {
      setStatus((s) => ({ ...s, [c.id]: "wrong" }));
      setMisses((n) => n + 1);
      setShake(c.id);
      setTimeout(() => setShake(null), 500);
      // The cards still in play move around after every miss, so guessing by position doesn't work.
      setRounds((rs) => {
        if (!rs) return rs;
        const cur = rs[r];
        const idle = shuffle(cur.cards.filter((x) => !status[x.id] && x.id !== c.id));
        let k = 0;
        const cards = cur.cards.map((x) => (!status[x.id] && x.id !== c.id ? idle[k++] : x));
        return rs.map((x, i) => (i === r ? { ...x, cards } : x));
      });
    }
    requestAnimationFrame(() => feedbackRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  function nextRound() {
    if (!rounds) return;
    setLast(null);
    if (r + 1 < rounds.length) {
      setR(r + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const s = Math.round((Date.now() - startedAt) / 1000);
    setSecs(s);
    setDone(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const all = JSON.parse(localStorage.getItem(KEY) || "{}");
      const prev = all[tree.slug];
      all[tree.slug] = { mistakes: prev ? Math.min(prev.mistakes, wrong) : wrong, plays: (prev?.plays ?? 0) + 1, at: new Date().toISOString() };
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {}
  }

  if (!rounds || !round) return <div className="kg-loading">Shuffling the deck…</div>;

  if (done) {
    const taps = steps.length;
    return (
      <div className="kg-end">
        <div className="eyebrow">KPI tree complete</div>
        <h1>You built {tree.company}&rsquo;s KPI tree.</h1>
        <div className="kg-stats">
          <div><b>{taps}</b><span>cards tapped</span></div>
          <div><b>{wrong}</b><span>wrong turns</span></div>
          <div><b>{taps ? Math.round(((taps - wrong) / taps) * 100) : 0}%</b><span>accuracy</span></div>
          <div><b>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</b><span>time</span></div>
        </div>
        <p className="lede">Watch how you built it. Each card appears in the order you found it. The red number shows how many tries it took.</p>
        <KpiTree3D tree={tree} meta={meta} />
        <details className="kg-path">
          <summary>Your full path, including every wrong turn</summary>
          <ol>
            {rounds.map((rd, i) => (
              <li key={i}>
                <b>{rd.title}</b>
                <div>
                  {steps.filter((s) => s.round === i).map((s, j) => (
                    <span key={j} className={s.ok ? "ok" : "no"}>{s.ok ? "✓" : "✗"} {s.text}</span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </details>
        <div className="hub-go">
          <Link className="btn" href={`/kpi/${next}`}>Build another tree</Link>
          <button className="ghost" onClick={() => location.reload()}>Play {tree.company} again</button>
          <Link className="btn ghost" href={`/t/${tree.slug}`}>Read the {tree.company} teardown</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="kg">
      <div className="kg-top">
        <Link href="/kpi" className="kg-back">← All products</Link>
        <span className="kg-count">Round {r + 1} of {rounds.length} · {wrong} wrong so far</span>
      </div>
      <div className="kg-progress" aria-hidden="true"><i style={{ width: `${((r + (roundDone ? 1 : found / round.need)) / rounds.length) * 100}%` }} /></div>

      <div className="kg-tree" aria-label="Your tree so far">
        <span className={`kg-node nsm ${nsmFound ? "on" : ""}`}>{nsmFound ? tree.nsm.text : "North star ?"}</span>
        {r >= 1 && (
          <div className="kg-drivers">
            {driversFound.map(({ d, i, on }) => (
              <span key={i} className={`kg-node ${on ? "on" : ""} ${round.driver === i ? "cur" : ""}`}>
                {on ? d.text : "Driver ?"}
                {on && r >= 2 && <small>{d.children.filter((_, ci) => status[`l${i}-${ci}`] === "right").length}/{d.children.length}</small>}
              </span>
            ))}
          </div>
        )}
      </div>

      <h1 className="kg-title">{tree.company}: {round.title}</h1>
      <p className="kg-prompt">{round.prompt} <span>{found}/{round.need} found. Cards reshuffle after every miss.</span></p>

      <div className="kg-deck">
        {round.cards.map((c) => (
          <button
            key={c.id}
            className={`kg-card ${status[c.id] ?? ""} ${shake === c.id ? "shake" : ""}`}
            onClick={() => tap(c)}
            disabled={!!status[c.id] || roundDone}
            aria-label={`${c.text}${status[c.id] === "right" ? ", correct" : status[c.id] === "wrong" ? ", wrong" : ""}`}
          >
            <span className="kg-mark" aria-hidden="true">{status[c.id] === "right" ? "✓" : status[c.id] === "wrong" ? "✗" : ""}</span>
            {c.text}
          </button>
        ))}
      </div>

      <div ref={feedbackRef} className={`kg-feedback ${last ? (last.ok ? "ok" : "no") : ""}`} aria-live="polite">
        {!last && <p className="kg-idle">Tap a card. Wrong picks don&rsquo;t cost anything, but each one tells you why it&rsquo;s wrong.</p>}
        {last && !last.ok && (
          <>
            <b>✗ Not &ldquo;{last.text}&rdquo;</b>
            <p><em>Why:</em> {last.why}</p>
            {last.hint && <p className="kg-hint"><em>Hint:</em> {last.hint}</p>}
          </>
        )}
        {last && last.ok && (
          <>
            <b>✓ &ldquo;{last.text}&rdquo; is right</b>
            <p><em>Why:</em> {last.why}</p>
            {last.how && <p className="kg-how"><em>How it matters:</em> {last.how}</p>}
          </>
        )}
        {roundDone && (
          <button className="kg-next" onClick={nextRound}>
            {r + 1 < rounds.length ? "Next round →" : "See your tree in 3D →"}
          </button>
        )}
      </div>
    </div>
  );
}
