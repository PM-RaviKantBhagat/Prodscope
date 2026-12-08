import type { KpiTree } from "@/lib/kpi/trees";

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const q = (s: string) => `“${s}”`;
/** Lowercase for use mid-sentence, keeping acronyms and names like CAC, EBITDA or DashPass. */
const lc = (s: string) => s.split(" ").map((w) => (/[A-Z].*[A-Z]/.test(w) ? w : w.toLowerCase())).join(" ");

/** Plain-language brief shown before the game starts. */
export function ProductBrief({ tree, onStart, cta }: { tree: KpiTree; onStart: () => void; cta: string }) {
  const b = tree.brief;
  return (
    <div className="kb">
      <div className="eyebrow">Before you start · 1 minute read</div>
      <h1>Meet {tree.company}</h1>
      <section className="kb-sec">
        <h2><span aria-hidden="true">📱</span> What it is</h2>
        <p>{b.what}</p>
      </section>
      {b.problems.length > 0 && (
        <section className="kb-sec">
          <h2><span aria-hidden="true">😣</span> The problem it solves</h2>
          <ul className="kb-probs">
            {b.problems.map((p, i) => (
              <li key={i}><b>{p.pain}</b><span>→ {p.fix}</span></li>
            ))}
          </ul>
        </section>
      )}
      {b.users.length > 0 && (
        <section className="kb-sec">
          <h2><span aria-hidden="true">👥</span> Who uses it</h2>
          <div className="kb-chips">{b.users.map((u) => <span key={u}>{u}</span>)}</div>
        </section>
      )}
      <section className="kb-sec">
        <h2><span aria-hidden="true">💰</span> How it makes money</h2>
        <p>{b.money}</p>
        {b.streams.length > 0 && <div className="kb-chips money">{b.streams.map((s) => <span key={s}>{s}</span>)}</div>}
      </section>
      {b.numbers.length > 0 && (
        <section className="kb-sec">
          <h2><span aria-hidden="true">📊</span> Key numbers</h2>
          <div className="kb-nums">
            {b.numbers.map((n) => (
              <div key={n.label}><b>{n.value}</b><span>{n.label}</span></div>
            ))}
          </div>
        </section>
      )}
      <div className="kb-goal">
        <b>Your mission</b>
        <p>Find the one number that tells {tree.company} it&rsquo;s working for its users. Then break it into smaller numbers a team can actually move.</p>
      </div>
      <button className="kg-next" onClick={onStart}>{cta}</button>
    </div>
  );
}

/** Plain-language walkthrough of the finished tree, shown after the 3D view. */
export function TreeStory({ tree }: { tree: KpiTree }) {
  const nsm = tree.nsm.text;
  const drivers = tree.drivers;
  const deep = drivers.reduce((a, d) => (d.children.length > a.children.length ? d : a), drivers[0]);
  const guard = tree.guardrails.slice(0, 3);
  return (
    <div className="ks">
      <h2>Your tree, explained simply</h2>

      <div className="ks-block">
        <div className="ks-k">What we were trying to do</div>
        <p>
          A business has hundreds of numbers. A KPI tree picks <b>one</b> number that shows {tree.company} is really helping its users, then
          breaks it into smaller numbers. That way every team knows which number it moves and how that helps the big one.
        </p>
      </div>

      <div className="ks-step">
        <span className="ks-n">1</span>
        <div>
          <div className="ks-k">The top: the north star</div>
          <p className="ks-big">{nsm}</p>
          <p>{tree.nsm.why}</p>
        </div>
      </div>

      <div className="ks-step">
        <span className="ks-n">2</span>
        <div>
          <div className="ks-k">The middle: what makes it go up</div>
          <p>
            {q(nsm)} can only grow if one of these {drivers.length} numbers grows. Each one is a different way to get more of the north star.
          </p>
        </div>
      </div>

      <div className="ks-branches">
        {drivers.map((d, i) => (
          <div key={i} className="ks-branch">
            <b>{d.text}</b>
            <p>{d.why}</p>
            <div className="ks-k">Moved by</div>
            <ul>
              {d.children.map((c, ci) => (
                <li key={ci}><b>{c.text}</b>: {c.why}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="ks-step">
        <span className="ks-n">3</span>
        <div>
          <div className="ks-k">The bottom: what a team works on this week</div>
          <p>
            The numbers under each branch are small enough for one team to own. For example, a team working on {q(deep.children[0]?.text ?? deep.text)} is
            really pushing up {q(deep.text)}, which pushes up {q(nsm)}.
          </p>
        </div>
      </div>

      <div className="ks-line">
        <div className="ks-k">The whole tree in one line</div>
        <p>
          {q(nsm)} goes up when {list(drivers.map((d) => q(d.text)))} go up.
        </p>
      </div>

      {guard.length > 0 && (
        <div className="ks-block">
          <div className="ks-k">🛡️ What to watch so growth doesn&rsquo;t break things</div>
          <p>
            These are <b>guardrails</b>, not part of the tree. Pushing them up won&rsquo;t grow the north star, but if they get worse, users or the
            business get hurt: {list(guard.map(q))}.
          </p>
        </div>
      )}

      <div className="ks-interview">
        <div className="ks-k">🎤 Say it in a PM interview</div>
        <ol>
          <li>&ldquo;For {tree.company}, I&rsquo;d pick <b>{nsm}</b> as the north star, because it only grows when users get what they came for.&rdquo;</li>
          <li>&ldquo;It breaks into {drivers.length} drivers: {list(drivers.map((d) => lc(d.text)))}.&rdquo;</li>
          <li>&ldquo;If I had to pick one to work on, I&rsquo;d go deeper on <b>{lc(deep.text)}</b>, through {list(deep.children.map((c) => lc(c.text)))}.&rdquo;</li>
          {guard[0] && <li>&ldquo;And I&rsquo;d watch <b>{lc(guard[0])}</b> so we don&rsquo;t grow in a way that hurts the product.&rdquo;</li>}
        </ol>
      </div>
    </div>
  );
}
