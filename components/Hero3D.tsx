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
            <div className="pv-logo">S</div>
            <div>
              <div className="pv-title">Swiggy</div>
              <div className="pv-sub">Food delivery and quick commerce</div>
            </div>
          </div>
          <div className="pv-chips">
            <em>Personas</em><em>Pain points</em><em>Journeys</em><em>Business model</em><em>Competitors</em><em>Ideas</em>
          </div>
        </div>
        <div className="layer l-nsm">
          <small>North star metric</small>
          <b>Weekly orders delivered on time</b>
        </div>
        <div className="layer l-kpi">
          <div className="pv-kpi">Active users<span><i style={{ width: "78%" }} /></span></div>
          <div className="pv-kpi">Orders / user<span><i style={{ width: "54%" }} /></span></div>
          <div className="pv-kpi">On-time rate<span><i style={{ width: "88%" }} /></span></div>
        </div>
        <div className="layer l-badge"><span>▶ Play as PM</span></div>
        <div className="layer l-badge2"><span>★ Interview ready</span></div>
        <div className="layer l-spark s1" /><div className="layer l-spark s2" /><div className="layer l-spark s3" />
      </div>
    </div>
  );
}
