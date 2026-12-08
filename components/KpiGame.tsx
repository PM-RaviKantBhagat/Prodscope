"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Decoy, KpiTree } from "@/lib/kpi/trees";
import { bumpDaily, dailySlug, isHard, loadProgress, saveProgress, setHard } from "@/lib/kpi/progress";
import { addRep, addReview, addXp, markTask } from "./useLearn";
import { celebrate } from "./celebrate";
import { trackGame } from "./trainApi";
import KpiTree3D, { type NodeMeta } from "./KpiTree3D";
import { ProductBrief, TreeStory } from "./KpiExplain";
import ShareBar from "./ShareBar";

type Option = { id: string; text: string; ok: boolean; why: string; hint?: string; how?: string };
type Question = {
  kind: "nsm" | "driver" | "leaf";
  label: string;
  ask: string;
  test: string;
  options: Option[];
  node: string;
  driver?: number;
};
type Answer = { q: number; text: string; ok: boolean };

const XP_FOR_TRY = [10, 5, 2];

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Picks decoys, preferring the ones used least so far, so the same wrong card doesn't keep coming back. */
function picker(pool: Decoy[]) {
  const used = new Map<string, number>();
  return (n: number, avoid: string[] = []) => {
    const list = shuffle(pool.filter((d) => !avoid.includes(d.text))).sort((a, b) => (used.get(a.text) ?? 0) - (used.get(b.text) ?? 0));
    const out = list.slice(0, n);
    out.forEach((d) => used.set(d.text, (used.get(d.text) ?? 0) + 1));
    return out;
  };
}

/** A first-principles nudge: what to ask yourself about this kind of wrong card. */
function hintFor(d: Decoy, parent: string | null, company: string): string {
  const above = parent ? `"${parent}"` : `a ${company} user's experience`;
  switch (d.type) {
    case "vanity":
      return "Could this number go up while users get nothing at all? Then it can't be the answer.";
    case "money":
      return "Money follows value. Look for what has to happen for a user first.";
    case "output":
      return "Is this something users feel, or something the team does? Pick what users feel.";
    case "guardrail":
      return `Good metric, wrong job: it keeps ${company} safe, but pushing it up doesn't grow ${above}.`;
    default:
      return parent
        ? `Run the test: if this went up tomorrow, would ${above} go up at ${company}? Pick the card with the most direct link.`
        : `Picture one ${company} user. Which number counts the moment they got what they came for?`;
  }
}

function buildQuestions(t: KpiTree, hard = false): Question[] {
  const n = hard ? 3 : 2;
  const nsm = t.nsm.text;
  const realTexts = [nsm, ...t.drivers.flatMap((d) => [d.text, ...d.children.map((c) => c.text)])];
  const toOpt =
    (parent: string | null) =>
    (d: Decoy, i: number): Option => ({ id: `x${i}-${d.text}`, text: d.text, ok: false, why: d.why, hint: hintFor(d, parent, t.company) });
  const pickNsm = picker(t.nsmDecoys);
  const pickDriver = picker(t.driverDecoys);
  const pickLeaf = picker([...t.leafDecoys, ...t.driverDecoys.filter((d) => d.type === "guardrail" || d.type === "other")]);

  const qs: Question[] = [
    {
      kind: "nsm",
      label: "The north star",
      ask: `What is the moment a ${t.company} user gets value?`,
      test: "Pick the number that only grows when users are genuinely better off. Money and downloads come after it.",
      node: "nsm",
      options: shuffle([
        { id: "nsm", text: nsm, ok: true, why: t.nsm.why, how: "This is the top of the tree. Every number below it exists to push it up." },
        ...pickNsm(n, realTexts).map(toOpt(null)),
      ]),
    },
  ];
  t.drivers.forEach((d, i) => {
    qs.push({
      kind: "driver",
      label: `Driver ${i + 1} of ${t.drivers.length}`,
      ask: `Which number directly moves "${nsm}"?`,
      test: "Test each card: if this number goes up, does the north star go up because of it?",
      node: `d${i}`,
      driver: i,
      options: shuffle([
        { id: `d${i}`, text: d.text, ok: true, why: d.why, how: `${d.text} → ${nsm}` },
        ...pickDriver(n, realTexts).map(toOpt(nsm)),
      ]),
    });
  });
  t.drivers.forEach((d, i) => {
    d.children.forEach((c, ci) => {
      qs.push({
        kind: "leaf",
        label: `${d.text}: ${ci + 1} of ${d.children.length}`,
        ask: `Which number directly moves "${d.text}"?`,
        test: "Go one level smaller: a number a team could work on this week.",
        node: `d${i}l${ci}`,
        driver: i,
        options: shuffle([
          { id: `l${i}-${ci}`, text: c.text, ok: true, why: c.why, how: `${c.text} → ${d.text} → ${nsm}` },
          ...pickLeaf(n, realTexts).map(toOpt(d.text)),
        ]),
      });
    });
  });
  return qs;
}

/** First-principles primer, shown before the first game and from "How it works". */
function Intro({ onStart, company }: { onStart: () => void; company: string }) {
  return (
    <div className="kg-intro">
      <div className="eyebrow">How a KPI tree works</div>
      <h1>One big number, broken into smaller numbers you can move.</h1>
      <p className="lede">Start with something simple: a coffee shop.</p>
      <div className="kg-ex" aria-label="Example: coffee shop KPI tree">
        <div className="kg-ex-top">☕ Cups sold per week<small>The north star: the moment customers get value</small></div>
        <div className="kg-ex-row">
          <div className="kg-ex-col">
            <b>Customers per week</b>
            <span>New walk-ins</span>
            <span>Regulars who come back</span>
          </div>
          <div className="kg-ex-x" aria-hidden="true">×</div>
          <div className="kg-ex-col">
            <b>Cups per visit</b>
            <span>Pastry combos</span>
            <span>Size upgrades</span>
          </div>
        </div>
      </div>
      <ol className="kg-rules">
        <li><b>Top:</b> one number that grows only when users get value.</li>
        <li><b>Middle:</b> the few numbers that make the top number bigger.</li>
        <li><b>Bottom:</b> numbers a team can work on this week.</li>
      </ol>
      <p className="kg-rule-test">The only test you need: <b>&ldquo;If this number goes up, does the one above it go up because of it?&rdquo;</b></p>
      <button className="kg-next" onClick={onStart}>Got it: meet {company} →</button>
    </div>
  );
}

export default function KpiGame({ tree, next, slugs }: { tree: KpiTree; next: string; slugs: string[] }) {
  const [qs, setQs] = useState<Question[] | null>(null);
  const [intro, setIntro] = useState(false);
  const [brief, setBrief] = useState(true);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<Record<string, "right" | "wrong">>({});
  const [last, setLast] = useState<Option | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [meta, setMeta] = useState<Record<string, NodeMeta>>({});
  const [xp, setXp] = useState(0);
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [done, setDone] = useState<null | { stars: number; firstTry: number; isDaily: boolean; dayStreak: number; totalXp: number }>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const [hard, setHardState] = useState(false);
  useEffect(() => {
    const h = isHard("kpi");
    setHardState(h);
    setQs(buildQuestions(tree, h));
    setIntro(!loadProgress().introSeen);
  }, [tree]);

  const q = qs?.[qi];
  const solved = !!q && q.options.some((o) => o.ok && picked[o.id] === "right");
  const triesNow = q ? q.options.filter((o) => picked[o.id]).length : 0;

  function startFromIntro() {
    const p = loadProgress();
    saveProgress({ ...p, introSeen: true });
    setIntro(false);
  }

  function pick(o: Option) {
    if (!q || solved || picked[o.id]) return;
    const tries = triesNow + 1;
    setAnswers((a) => [...a, { q: qi, text: o.text, ok: o.ok }]);
    setLast(o);
    setPicked((p) => ({ ...p, [o.id]: o.ok ? "right" : "wrong" }));
    if (o.ok) {
      let earned = (XP_FOR_TRY[tries - 1] ?? 1) * (hard ? 2 : 1);
      const s = tries === 1 ? streak + 1 : 0;
      if (s > 0 && s % 3 === 0) {
        earned += 5;
        setToast(`🔥 ${s} in a row! +5 bonus`);
      }
      setStreak(s);
      setBest((b) => Math.max(b, s));
      setXp((x) => x + earned);
      setGain({ n: earned, key: Date.now() });
      setMeta((m) => ({ ...m, [q.node]: { step: Object.keys(m).length + 1, tries } }));
      // Anything that took more than one try comes back for review tomorrow.
      if (tries > 1) addReview({ id: `kpi:${tree.slug}:${q.node}`, q: `${tree.company}: ${q.ask}`, a: o.text, why: o.why, from: `/kpi/${tree.slug}` });
      const nq = qs![qi + 1];
      if (q.kind === "leaf" && (!nq || nq.driver !== q.driver)) setToast(`🌿 "${tree.drivers[q.driver!].text}" branch complete!`);
      if (q.kind === "driver" && nq?.kind === "leaf") setToast("🌳 All drivers found! Now go one level deeper.");
      setTimeout(() => nextRef.current?.focus(), 50);
    } else {
      setStreak(0);
      setShake(o.id);
      setTimeout(() => setShake(null), 450);
    }
  }

  const finish = useCallback(() => {
    if (!qs) return;
    const firstTry = qs.filter((_, i) => answers.find((a) => a.q === i)?.ok).length;
    const ratio = firstTry / qs.length;
    const stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
    const p = loadProgress();
    const prev = p.trees[tree.slug];
    const isDaily = dailySlug(slugs) === tree.slug;
    const daily = isDaily ? bumpDaily(p.daily) : p.daily;
    const mistakes = answers.filter((a) => !a.ok).length;
    const saved = {
      ...p,
      xp: p.xp + xp,
      daily,
      trees: {
        ...p.trees,
        [tree.slug]: { stars: Math.max(prev?.stars ?? 0, stars), xp: Math.max(prev?.xp ?? 0, xp), mistakes: prev ? Math.min(prev.mistakes, mistakes) : mistakes, plays: (prev?.plays ?? 0) + 1, at: new Date().toISOString() },
      },
    };
    saveProgress(saved);
    addXp(xp, `kpi:${tree.slug}`, stars);
    // A finished tree is practice of two thinking moves: choosing the metric and writing the equation.
    const nsmFirst = answers.find((a) => a.q === 0)?.ok;
    addRep("metric", nsmFirst ? 5 : 3, `kpi:${tree.slug}:nsm`);
    addRep("equation", stars + 2, `kpi:${tree.slug}`);
    if (stars === 3) setTimeout(() => celebrate({ emoji: hard ? "🔥" : "🌳", count: hard ? 70 : 50 }), 300);
    trackGame("KPI tree finished", `/kpi/${tree.slug}`);
    if (isDaily) markTask("kpi");
    setDone({ stars, firstTry, isDaily, dayStreak: daily.streak, totalXp: saved.xp });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [qs, answers, tree.slug, slugs, xp, hard]);

  function goNext() {
    if (!qs) return;
    setLast(null);
    setToast(null);
    if (qi + 1 < qs.length) setQi(qi + 1);
    else finish();
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  if (!qs || !q) return <div className="kg-loading">Shuffling the deck…</div>;
  if (intro) return <Intro onStart={startFromIntro} company={tree.company} />;
  if (brief) return <ProductBrief tree={tree} onStart={() => { setBrief(false); window.scrollTo({ top: 0 }); }} cta={answers.length ? "Back to the game →" : `Build ${tree.company}'s tree →`} />;

  if (done) {
    const mistakes = answers.filter((a) => !a.ok).length;
    return (
      <div className="kg-end">
        <div className="kg-stars" aria-label={`${done.stars} of 3 stars`}>
          {[1, 2, 3].map((s) => (
            <span key={s} className={s <= done.stars ? "on" : ""} style={{ "--s": s } as React.CSSProperties}>★</span>
          ))}
        </div>
        <h1>You built {tree.company}&rsquo;s KPI tree!</h1>
        {done.isDaily && <p className="kg-daily-done">🔥 Today&rsquo;s tree done. Day streak: <b>{done.dayStreak}</b></p>}
        <div className="kg-stats three">
          <div><b>{done.firstTry}/{qs.length}</b><span>right first time</span></div>
          <div><b>{best}</b><span>best streak</span></div>
          <div><b>{mistakes}</b><span>wrong picks</span></div>
        </div>
        <p className="lede">Here&rsquo;s the tree you built, in the order you found each number. Red badges show where it took more than one try.</p>
        <KpiTree3D tree={tree} meta={meta} />
        <TreeStory tree={tree} />
        <ShareBar p={{ k: "kpi", c: tree.company, s: String(done.stars), slug: tree.slug }} label="Share your tree" />
        <details className="kg-path">
          <summary>Review every question</summary>
          <ol>
            {qs.map((qq, i) => (
              <li key={i}>
                <b>{qq.ask}</b>
                <div>
                  {answers.filter((a) => a.q === i).map((a, j) => (
                    <span key={j} className={a.ok ? "ok" : "no"}>{a.ok ? "✓" : "✗"} {a.text}</span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </details>
        <div className="hub-go">
          <Link className="btn" href={`/kpi/${next}`}>Next tree →</Link>
          <button className="ghost" onClick={() => location.reload()}>{done.stars < 3 ? "Try for 3 stars" : "Play again"}</button>
          {!hard && done.stars === 3 && <button className="ghost" onClick={() => { setHard(true, "kpi"); location.reload(); }}>💪 Replay in Hard mode (2× points)</button>}
          <Link className="btn ghost" href={`/rca/${tree.slug}`}>🚨 Now: why did {tree.company}&rsquo;s numbers drop?</Link>
          <Link className="btn ghost" href={`/t/${tree.slug}`}>Read the {tree.company} teardown</Link>
        </div>
      </div>
    );
  }

  const foundDrivers = tree.drivers.map((d, i) => ({ d, i, on: !!meta[`d${i}`] }));
  const curDriver = q.kind === "leaf" ? q.driver! : null;

  return (
    <div className="kg">
      <div className="kg-top">
        <Link href="/kpi" className="kg-back">← All products</Link>
        <div className="kg-hud">
          {hard && <span className="kg-hard-badge" title="Four cards, no hints, double points">💪 Hard</span>}
          <span className={`kg-streak ${streak >= 3 ? "hot" : ""}`} title="Right first time in a row">🔥 {streak}</span>
          <button className="link kg-how-btn" onClick={() => setBrief(true)}>About {tree.company}</button>
          <button className="link kg-how-btn" onClick={() => setIntro(true)}>How it works</button>
        </div>
      </div>
      <div className="kg-progress" aria-label={`Question ${qi + 1} of ${qs.length}`}>
        <i style={{ width: `${((qi + (solved ? 1 : 0)) / qs.length) * 100}%` }} />
      </div>

      <div className="kg-tree" aria-label="Your tree so far">
        <span className={`kg-node nsm ${meta.nsm ? "on" : ""} ${q.kind === "nsm" ? "cur" : ""}`}>{meta.nsm ? tree.nsm.text : "North star ?"}</span>
        <div className="kg-drivers">
          {foundDrivers.map(({ d, i, on }) => (
            <span key={i} className={`kg-node ${on ? "on" : ""} ${(q.kind === "driver" && q.driver === i) || curDriver === i ? "cur" : ""}`}>
              {on ? d.text : "?"}
              {on && <small>{d.children.filter((_, ci) => meta[`d${i}l${ci}`]).length}/{d.children.length}</small>}
            </span>
          ))}
        </div>
        {curDriver !== null && (
          <div className="kg-leaves">
            {tree.drivers[curDriver].children.map((c, ci) => (
              <span key={ci} className={`kg-node leaf ${meta[`d${curDriver}l${ci}`] ? "on" : ""}`}>{meta[`d${curDriver}l${ci}`] ? c.text : "?"}</span>
            ))}
          </div>
        )}
      </div>

      <div className="kg-q" key={qi}>
        <div className="kg-label">{q.label} · Question {qi + 1} of {qs.length}</div>
        <h1 className="kg-title">{q.ask}</h1>
        <p className="kg-test">💭 {q.test}</p>

        <div className="kg-deck three">
          {q.options.map((o) => (
            <button
              key={o.id}
              className={`kg-card ${picked[o.id] ?? ""} ${shake === o.id ? "shake" : ""}`}
              onClick={() => pick(o)}
              disabled={!!picked[o.id] || solved}
              aria-label={`${o.text}${picked[o.id] === "right" ? ", correct" : picked[o.id] === "wrong" ? ", wrong" : ""}`}
            >
              <span className="kg-mark" aria-hidden="true">{picked[o.id] === "right" ? "✓" : picked[o.id] === "wrong" ? "✗" : ""}</span>
              {o.text}
            </button>
          ))}
        </div>
      </div>

      {toast && <div className="kg-toast" role="status">{toast}</div>}

      <div className={`kg-feedback ${last ? (last.ok ? "ok" : "no") : ""}`} aria-live="polite">
        {!last && <p className="kg-idle">{hard ? "Hard mode: four cards, no hints, double points. A wrong pick still shows you why." : <>Pick a card. A wrong pick costs nothing: you&rsquo;ll see why it&rsquo;s wrong and get a hint.</>}</p>}
        {last && !last.ok && (
          <>
            <b>✗ Not &ldquo;{last.text}&rdquo;. Try again.</b>
            <p><em>Why:</em> {last.why}</p>
            {last.hint && !hard && <p className="kg-hint">💡 {last.hint}</p>}
          </>
        )}
        {last && last.ok && (
          <>
            <b>✓ {triesNow === 1 ? "Right first time!" : "Got it!"}</b>
            <p><em>Why:</em> {last.why}</p>
            {last.how && <p className="kg-how"><em>How it rolls up:</em> {last.how}</p>}
            <button ref={nextRef} className="kg-next" onClick={goNext}>
              {qi + 1 < qs.length ? "Next question →" : "See your tree in 3D →"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
