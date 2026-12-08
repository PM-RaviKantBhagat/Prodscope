"use client";

import Link from "next/link";
import { useAccount } from "./useAccount";

/** Header link: "Log in" and "Sign up" for guests, the first name for signed-in people. */
export default function AccountLink() {
  const { ready, user } = useAccount();
  if (!ready) return <span className="acct-link ph" aria-hidden="true" />;
  if (!user)
    return (
      <>
        <Link href="/login" className="acct-link login">Log in</Link>
        <Link href="/signup" className="acct-link cta">Sign up</Link>
      </>
    );
  return (
    <>
      {user.isAdmin && <Link href="/admin" className="acct-link dash" title="Your private product dashboard">📊<span className="acct-n">Dashboard</span></Link>}
      <Link href="/my" className="acct-link" title={user.email}><span className="acct-av" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span><span className="acct-n">{user.name.split(" ")[0]}</span></Link>
    </>
  );
}
