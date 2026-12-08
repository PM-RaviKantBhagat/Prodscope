"use client";

import { useEffect } from "react";
import { createCode, getCode, pushIfChanged, SYNC_CODE_KEY, syncNow } from "@/lib/sync";
import { useAccount, loadAccount } from "./useAccount";

/** When someone is signed in, their progress lives under their account: linked once, then saved every minute. */
export default function AccountSync() {
  const { user } = useAccount();
  useEffect(() => {
    if (!user) return;
    let stop = false;
    (async () => {
      try {
        if (user.syncCode) {
          if (getCode() !== user.syncCode) {
            localStorage.setItem(SYNC_CODE_KEY, user.syncCode);
            await syncNow(user.syncCode);
          }
        } else {
          const code = getCode() || (await createCode());
          await fetch("/api/auth/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ syncCode: code }) });
          await loadAccount(true);
        }
      } catch {}
    })();
    const t = setInterval(() => !stop && pushIfChanged().catch(() => {}), 60_000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [user]);
  return null;
}
