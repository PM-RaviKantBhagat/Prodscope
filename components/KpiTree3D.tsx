"use client";

import { useState } from "react";
import type { KpiTree } from "@/lib/kpi/trees";

export type NodeMeta = { step: number; tries: number };

/**
 * The finished KPI tree, floating in 3D. Nodes appear in the order the player found them,
 * each at its own depth, and the whole tree sways slowly. "Replay" runs the build again.
 */
export default function KpiTree3D({ tree, meta }: { tree: KpiTree; meta: Record<string, NodeMeta> }) {
  const [run, setRun] = useState(0);
  const total = Object.keys(meta).length || 1;

  const node = (key: string, text: string, why: string, level: 0 | 1 | 2) => {
    const m = meta[key];
    const step = m?.step ?? total;
    return (
      <div className={`kt-node lv${level}`} style={{ "--d": `${0.3 + step * 0.32}s` } as React.CSSProperties} title={why}>
        <span className="kt-step">{step}</span>
        <b>{text}</b>
        {m && m.tries > 1 && <span className="kt-tries" title={`${m.tries} tries`}>{m.tries}</span>}
      </div>
    );
  };

  return (
    <div className="kt3d">
      <div className="kt3d-stage" key={run}>
        <div className="kt3d-plane">
          <div className="kt-root">{node("nsm", tree.nsm.text, tree.nsm.why, 0)}</div>
          <div className="kt-stem" style={{ "--d": "0.5s" } as React.CSSProperties} />
          <ul className="kt-branches" style={{ "--n": tree.drivers.length } as React.CSSProperties}>
            {tree.drivers.map((d, i) => (
              <li key={i} className="kt-branch">
                {node(`d${i}`, d.text, d.why, 1)}
                <ul className="kt-leaves">
                  {d.children.map((c, ci) => (
                    <li key={ci}>{node(`d${i}l${ci}`, c.text, c.why, 2)}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
        <div className="kt3d-glow" />
      </div>
      <div className="kt3d-foot">
        <span><i className="kt-step">1</i> order you found it</span>
        <span><i className="kt-tries">3</i> tries it took</span>
        <button className="ghost" onClick={() => setRun((n) => n + 1)}>↻ Replay the build</button>
      </div>
    </div>
  );
}
