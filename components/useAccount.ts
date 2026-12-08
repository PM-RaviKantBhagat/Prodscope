"use client";

import { useEffect, useState } from "react";

export type Account = { name: string; email: string; phone: string; verified: boolean; syncCode: string; since: string; isAdmin?: boolean; hasPassword?: boolean };
type State = { ready: boolean; user: Account | null };

let cache: State | null = null;
let inflight: Promise<State> | null = null;
const EVT = "prodscope-account";

export async function loadAccount(force = false): Promise<State> {
  if (cache && !force) return cache;
  inflight ??= fetch("/api/auth/me", { cache: "no-store" })
    .then((r) => r.json())
    .then((j) => ({ ready: true, user: (j.user as Account) ?? null }))
    .catch(() => ({ ready: true, user: null }))
    .finally(() => {
      inflight = null;
    });
  cache = await inflight;
  window.dispatchEvent(new Event(EVT));
  return cache;
}

export function clearAccount() {
  cache = { ready: true, user: null };
  window.dispatchEvent(new Event(EVT));
}

/** The signed-in account (or null), shared across components. */
export function useAccount(): State {
  const [s, setS] = useState<State>(cache ?? { ready: false, user: null });
  useEffect(() => {
    const on = () => cache && setS(cache);
    window.addEventListener(EVT, on);
    loadAccount().then(setS);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return s;
}
