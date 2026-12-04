"use client";

import { useRef } from "react";

/**
 * A 3D stack of floating report layers for the home hero.
 * The whole scene turns gently toward the pointer; each layer sits at its own depth.
 */
export default function Hero3D() {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--sx", `${(-y * 14 + 14).toFixed(2)}deg`);
    el.style.setProperty("--sy", `${(x * 20 - 18).toFixed(2)}deg`);
  };
  const onLeave = () => {
    ref.current?.style.removeProperty("--sx");
    ref.current?.style.removeProperty("--sy");
  };

  return (
    <div className="scene3d" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} aria-hidden="true">
      <div className="scene3d-floor" />
      <div className="scene3d-stack">
        <div className="layer l-base">
          <div className="pv-head">
            <div className="pv-logo">🏨</div>
            <div>
              <div className="pv-title">Support costs are climbing</div>
              <div className="pv-sub">StayEasy case · Step 3 of 6</div>
            </div>
          </div>
          <div className="pv-q">Write support cost as an equation of things users do.</div>
          <div className="pv-ans"><span style={{ width: "92%" }} /><span style={{ width: "78%" }} /><span style={{ width: "60%" }} /></div>
        </div>
        <div className="layer l-nsm">
          <small>Coach</small>
          <b>4/5 Strong step. Now split contacts by reason.</b>
        </div>
        <div className="layer l-kpi">
          <div className="pv-kpi">🧮 Equation<span><i style={{ width: "78%" }} /></span></div>
          <div className="pv-kpi">🔎 Data<span><i style={{ width: "54%" }} /></span></div>
          <div className="pv-kpi">🧊 Root cause<span><i style={{ width: "88%" }} /></span></div>
        </div>
        <div className="layer l-badge"><span>+10 XP</span></div>
        <div className="layer l-badge2"><span>🔥 3 in a row</span></div>
        <div className="layer l-spark s1" /><div className="layer l-spark s2" /><div className="layer l-spark s3" />
      </div>
    </div>
  );
}
