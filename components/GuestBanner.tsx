"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount } from "./useAccount";

const PREVIEW = ["/cases", "/drills", "/basics", "/kpi", "/rca", "/build", "/library", "/videos"];

/** On list pages, tell guests this is a preview and that a free account opens everything. */
export default function GuestBanner() {
  const path = usePathname();
  const { ready, user } = useAccount();
  if (!ready || user || !PREVIEW.includes(path)) return null;
  return (
    <div className="guest-banner" role="status">
      <span aria-hidden="true">🔒</span>
      <p><b>You&rsquo;re looking at a preview.</b> Create a free account to open any case, game or teardown.</p>
      <div className="gb-go">
        <Link className="btn" href={`/signup?next=${encodeURIComponent(path)}`}>Sign up free</Link>
        <Link className="btn ghost" href={`/login?next=${encodeURIComponent(path)}`}>Log in</Link>
      </div>
    </div>
  );
}
