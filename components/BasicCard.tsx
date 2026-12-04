"use client";

import Link from "next/link";
import { useState } from "react";
import type { Basic } from "@/lib/basics";
import type { Background } from "@/lib/curriculum";

/** A basic concept, readable in place without leaving the case. */
export default function BasicCard({ basic, background, open: startOpen = false }: { basic: Basic; background: string; open?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [reveal, setReveal] = useState(false);
  const bridge = basic.bridge[(background || "general") as Background] ?? basic.bridge.general;
  return (
    <div className={`bc ${open ? "open" : ""}`}>
      <button className="bc-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span aria-hidden="true">{basic.icon}</span>
        <span>
          <b>{basic.title}</b>
          <small>{basic.oneLine}</small>
        </span>
        <span className="bc-chev" aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="bc-body">
          {basic.body.map((p) => <p key={p}>{p}</p>)}
          <div className="dr-bridge"><div className="dr-k">From your world</div><p>{bridge}</p></div>
          <div className="dr-example"><b>Example:</b> {basic.example}</div>
          <div className="bc-check">
            <b>Quick check:</b> {basic.check.q}
            {reveal ? <p className="bc-ans">{basic.check.a}</p> : <button className="link" onClick={() => setReveal(true)}>Think, then show the answer</button>}
          </div>
          <Link href={`/basics/${basic.slug}`} className="bc-more">Open as a page →</Link>
        </div>
      )}
    </div>
  );
}
