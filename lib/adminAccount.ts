import { cookies } from "next/headers";
import { readSession, SESSION_COOKIE } from "./auth";
import { getStore } from "./store";

/** The owner's email: ADMIN_EMAIL if set, otherwise the Gmail that sends account emails. */
export const ownerEmail = () => (process.env.ADMIN_EMAIL || process.env.GMAIL_USER || "").trim().toLowerCase();

export const isOwnerEmail = (email?: string | null) => !!email && !!ownerEmail() && email.toLowerCase() === ownerEmail();

/** True when the signed-in account is the owner's confirmed account. */
export async function ownerSignedIn(): Promise<boolean> {
  const id = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return false;
  const u = await getStore().getUserById(id).catch(() => null);
  return !!u?.verifiedAt && isOwnerEmail(u.email);
}
