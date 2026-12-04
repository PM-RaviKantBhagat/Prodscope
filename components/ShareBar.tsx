"use client";

import { useState } from "react";
import { shareQuery, shareText, type ShareParams } from "@/lib/share";

/** Share a result: LinkedIn, WhatsApp, X, or copy. The link opens a page with a preview image and a "try it yourself" button. */
export default function ShareBar({ p, label = "Share your result" }: { p: ShareParams; label?: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/share?${shareQuery(p)}`;
  const t = shareText(p);
  const msg = `${t.title}. ${t.sub}`;
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  return (
    <div className="share-bar">
      <b>{label}</b>
      <div className="share-btns">
        <button className="ghost" onClick={() => open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`)}>LinkedIn</button>
        <button className="ghost" onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${msg} ${url}`)}`)}>WhatsApp</button>
        <button className="ghost" onClick={() => open(`https://x.com/intent/post?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(url)}`)}>X</button>
        <button
          className="ghost"
          onClick={async () => {
            if (navigator.share) {
              await navigator.share({ title: t.title, text: msg, url }).catch(() => {});
              return;
            }
            await navigator.clipboard?.writeText(`${msg} ${url}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
