"use client";

import type { StepFeedback } from "@/lib/ai";

const KEY_STORAGE = "teardown.apiKey";

export async function checkRep(body: object): Promise<StepFeedback> {
  let apiKey = "";
  try {
    apiKey = localStorage.getItem(KEY_STORAGE) ?? "";
  } catch {}
  const res = await fetch("/api/train", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, apiKey: apiKey || undefined }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "The coach couldn't respond. Try again.");
  return data.feedback as StepFeedback;
}

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Passes in a row within this browser tab: the session combo. */
export function bumpCombo(passed: boolean) {
  try {
    const n = passed ? Number(sessionStorage.getItem("prodscope-combo") ?? 0) + 1 : 0;
    sessionStorage.setItem("prodscope-combo", String(n));
    const reps = Number(sessionStorage.getItem("prodscope-session-reps") ?? 0) + 1;
    sessionStorage.setItem("prodscope-session-reps", String(reps));
    return { combo: n, reps };
  } catch {
    return { combo: 0, reps: 0 };
  }
}

export function sessionInfo() {
  try {
    return { combo: Number(sessionStorage.getItem("prodscope-combo") ?? 0), reps: Number(sessionStorage.getItem("prodscope-session-reps") ?? 0) };
  } catch {
    return { combo: 0, reps: 0 };
  }
}

/** Tell the private dashboard a game was finished (no personal data; counted like a page visit). */
export function trackGame(feature: "KPI tree finished" | "Root-cause case solved" | "Startup game finished", path: string) {
  try {
    fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path, feature }) }).catch(() => {});
  } catch {}
}
