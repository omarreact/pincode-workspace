import { baseLocalPart, pickLocalPart } from "./official-email";
import { db, loadMember, notify, str, type Row } from "./kit.server";

/**
 * Official company addresses (name@pincodeit.com) through Cloudflare Email Routing.
 *
 * When a member is approved we reserve a free address, register their personal
 * inbox as a Cloudflare destination (Cloudflare emails them a one-time confirm
 * link), and once that is confirmed add a rule that forwards the address to it.
 * Cloudflare only allows a forward rule to a *verified* destination, so this
 * runs in two steps and is safe to call again until it reaches "active".
 *
 * Off (and harmless) until CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_ZONE_ID and
 * CLOUDFLARE_ROUTING_API_TOKEN are set. The token needs the permissions
 * "Email Routing Rules: Edit" (zone) and "Email Routing Addresses: Edit" (account).
 */

type Env = Record<string, string | undefined>;
const API = "https://api.cloudflare.com/client/v4";

export type OfficialEmail = { configured: boolean; address: string | null; status: "none" | "awaiting_verification" | "active" };

function settings(env: Env = process.env) {
  const account = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const zone = env.CLOUDFLARE_ZONE_ID?.trim();
  const token = env.CLOUDFLARE_ROUTING_API_TOKEN?.trim();
  const domain = (env.OFFICIAL_MAIL_DOMAIN?.trim() || "pincodeit.com").toLowerCase();
  return account && zone && token ? { account, zone, token, domain } : null;
}

export function officialEmailConfigured(env: Env = process.env): boolean {
  return settings(env) !== null;
}

async function cf<T>(token: string, path: string, init?: { method: string; body: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: init ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => null)) as { success?: boolean; result?: T; errors?: { code: number }[] } | null;
  if (!res.ok || !body || body.success === false) {
    throw new Error(`Cloudflare refused the request (${body?.errors?.map((e) => e.code).join(",") || res.status}).`);
  }
  return body.result as T;
}

type CfRule = { id: string; matchers?: { value?: string }[] };
type CfAddress = { email: string; verified: string | null };

async function allPages<T>(token: string, path: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await cf<T[]>(token, `${path}${path.includes("?") ? "&" : "?"}per_page=50&page=${page}`);
    out.push(...batch);
    if (batch.length < 50) break;
  }
  return out;
}

function view(row: Row | undefined): OfficialEmail {
  const status = str(row ?? {}, "official_status");
  return {
    configured: officialEmailConfigured(),
    address: str(row ?? {}, "official_email") || null,
    status: status === "active" || status === "awaiting_verification" ? status : "none",
  };
}

/** Create or advance the official address for one member. Never throws. */
export async function provisionOfficialEmail(userId: string): Promise<OfficialEmail> {
  const sql = await db();
  const read = async () => (await sql<Row>`select official_email, official_status, email, name, status from members where user_id = ${userId} limit 1`)[0];
  try {
    const cfg = settings();
    let row = await read();
    if (!cfg || !row || str(row, "status") !== "active") return view(row);

    // 1. Reserve an address (unique in our table and not already a rule in Cloudflare).
    if (!str(row, "official_email")) {
      const rules = await allPages<CfRule>(cfg.token, `/zones/${cfg.zone}/email/routing/rules`);
      const ours = await sql<Row>`select official_email from members where official_email is not null`;
      const taken = new Set<string>([
        ...rules.flatMap((r) => (r.matchers ?? []).map((m) => (m.value ?? "").toLowerCase().split("@")[0])),
        ...ours.map((r) => str(r, "official_email").toLowerCase().split("@")[0]),
      ]);
      const base = baseLocalPart(str(row, "name"), str(row, "email"));
      for (let attempt = 0; attempt < 5; attempt++) {
        const address = `${pickLocalPart(base, taken)}@${cfg.domain}`;
        try {
          await sql`update members set official_email = ${address}, official_status = 'awaiting_verification' where user_id = ${userId} and official_email is null`;
          break;
        } catch {
          taken.add(address.split("@")[0]); // lost a race on the unique index: try the next name
        }
      }
      row = await read();
    }
    const address = str(row, "official_email");
    if (!address) return view(row);

    // 2. Make sure the personal inbox is a Cloudflare destination, and see if it is confirmed yet.
    const personal = str(row, "email").toLowerCase();
    const addresses = await allPages<CfAddress>(cfg.token, `/accounts/${cfg.account}/email/routing/addresses`);
    let dest = addresses.find((a) => a.email.toLowerCase() === personal);
    const wasKnown = Boolean(dest);
    if (!dest) dest = await cf<CfAddress>(cfg.token, `/accounts/${cfg.account}/email/routing/addresses`, { method: "POST", body: { email: personal } });
    if (!dest.verified) {
      if (!wasKnown) {
        await notify(sql, userId, "access", "Confirm your official email", `Cloudflare sent a confirmation link to ${personal}. Open it to switch on ${address}.`, "/profile");
      }
      return view(await read());
    }

    // 3. Confirmed: add the forwarding rule once.
    const rules = await allPages<CfRule>(cfg.token, `/zones/${cfg.zone}/email/routing/rules`);
    if (!rules.some((r) => (r.matchers ?? []).some((m) => (m.value ?? "").toLowerCase() === address.toLowerCase()))) {
      await cf(cfg.token, `/zones/${cfg.zone}/email/routing/rules`, {
        method: "POST",
        body: {
          name: `Official address for ${str(row, "name")}`.slice(0, 200),
          enabled: true,
          matchers: [{ type: "literal", field: "to", value: address }],
          actions: [{ type: "forward", value: [personal] }],
        },
      });
    }
    await sql`update members set official_status = 'active' where user_id = ${userId}`;
    await notify(sql, userId, "access", "Your official email is ready", `${address} now forwards to ${personal}.`, "/profile");
    return view(await read());
  } catch (error) {
    console.error("[official-email]", error instanceof Error ? error.message : error);
    return view(await read());
  }
}

export async function myOfficialEmail(userId: string, refresh = false): Promise<OfficialEmail> {
  const sql = await db();
  const member = await loadMember(sql, userId);
  if (!member || member.status !== "active") throw new Error("Your account must be active.");
  if (refresh) return provisionOfficialEmail(userId);
  const rows = await sql<Row>`select official_email, official_status from members where user_id = ${userId}`;
  return view(rows[0]);
}
