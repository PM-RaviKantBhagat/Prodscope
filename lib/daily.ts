/**
 * Daily content is the same for everyone and switches at midnight India time,
 * so the server and every browser agree on "today's" product.
 */
export function dayKey(d = new Date()): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function dayHash(day = dayKey(), salt = ""): number {
  let h = 2166136261;
  for (const c of day + salt) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Days since a fixed start, used to rotate through lists in order. */
export function dayNumber(day = dayKey()): number {
  return Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
}
