"use client";

import { useEffect } from "react";
import { getCode, pushIfChanged, syncNow } from "@/lib/sync";

/** If this browser has a sync code, pull on load and save changes every minute and when the tab is hidden. */
export default function AutoSync() {
  useEffect(() => {
    if (!getCode()) return;
    syncNow().catch(() => {});
    const push = () => pushIfChanged().catch(() => {});
    const t = setInterval(push, 60_000);
    const onHide = () => document.visibilityState === "hidden" && push();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return null;
}
