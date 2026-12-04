"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { hasConsent } from "./ConsentGate";

/** Sends one small beacon per page view to /api/track for the private dashboard. */
export default function Track() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || !hasConsent()) return;
    try {
      const source = new URLSearchParams(window.location.search).get("utm_source") ?? "";
      const body = JSON.stringify({ path: pathname, source });
      const sent = navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }));
      if (!sent) fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
    } catch {
      // ignore
    }
  }, [pathname]);
  return null;
}
