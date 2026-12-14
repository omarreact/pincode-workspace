/** Pure helpers for official addresses (no I/O, so they can be unit-tested directly). */

/** Local parts that must never be given to a person: shared mailboxes and common system names. */
export const RESERVED_LOCAL_PARTS: ReadonlySet<string> = new Set([
  "admin", "administrator", "info", "support", "sales", "billing", "domains", "contact", "hello", "help",
  "noreply", "no-reply", "postmaster", "abuse", "webmaster", "hostmaster", "security", "root", "mail",
  "team", "hr", "careers", "jobs", "press", "legal", "privacy", "dmarc", "www", "ftp",
]);

/** First usable word of a name, lower-case ASCII letters and digits only, at most 20 characters. */
export function baseLocalPart(name: string, personalEmail = ""): string {
  const fromName = name.normalize("NFKD").toLowerCase().match(/[a-z0-9]+/g)?.[0] ?? "";
  const fromEmail = personalEmail.split("@")[0]?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  const base = (fromName.length >= 2 ? fromName : fromEmail.length >= 2 ? fromEmail : "member").slice(0, 20);
  return /^[a-z]/.test(base) ? base : `m${base}`;
}

/** base, then base2, base3 … skipping reserved and already-taken names. */
export function pickLocalPart(base: string, taken: ReadonlySet<string>): string {
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? base : `${base}${n}`;
    if (!RESERVED_LOCAL_PARTS.has(candidate) && !taken.has(candidate)) return candidate;
  }
  throw new Error("No free official address could be found.");
}
