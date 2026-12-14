import { createHash } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { db, loadMember, requireActive, str, type Row } from "./kit.server";
import { incomingCalls } from "./meet.server";

/**
 * Presence + WebRTC signaling for Nearby share.
 *
 * - "Nearby" means two people reach the server from the same public IP (same
 *   Wi-Fi / office router). The room id is a salted hash of that IP, so raw
 *   addresses are never stored or shown.
 * - Any other active member who has the page open is "online" and can be
 *   reached from a different network. The file still goes device to device
 *   (through an encrypted relay when a direct path is impossible); only short
 *   connection-setup messages pass through this server.
 */
function roomForRequest(): string {
  const headers = getRequest().headers;
  const ip = headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const salt = process.env.BETTER_AUTH_SECRET ?? "pincode-nearby";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** A browser tab polls every few seconds; mobile browsers throttle hidden tabs, so be forgiving. */
const PEER_TTL_SECONDS = 25;
const KINDS = new Set(["offer", "answer", "ice", "bye"]);
const MAX_SIGNALS_PER_10S = 150;

export type NearbyPerson = { userId: string; name: string; nearby: boolean };

export async function nearbyPoll(userId: string, input: { after?: number }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const room = roomForRequest();
  await sql`
    insert into nearby_peers (user_id, room, name, last_seen) values (${userId}, ${room}, ${member.name}, now())
    on conflict (user_id) do update set room = excluded.room, name = excluded.name, last_seen = now()
  `;
  const online = await sql<Row>`
    select p.user_id, p.name, p.room from nearby_peers p
    join members m on m.user_id = p.user_id and m.status = 'active'
    where p.user_id <> ${userId} and p.last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second'
    order by p.name
  `;
  const people: NearbyPerson[] = online.map((row) => ({
    userId: str(row, "user_id"),
    name: str(row, "name"),
    nearby: str(row, "room") === room,
  }));
  const onlineIds = new Set(people.map((p) => p.userId));
  const rest = await sql<Row>`
    select user_id, name from members where status = 'active' and user_id <> ${userId} order by name limit 300
  `;
  const offline = rest.map((row) => ({ userId: str(row, "user_id"), name: str(row, "name") })).filter((p) => !onlineIds.has(p.userId));

  const after = Number.isFinite(input.after) ? Number(input.after) : 0;
  const signals = await sql<Row>`
    select id, from_user, kind, payload from nearby_signals
    where to_user = ${userId} and id > ${after} and created_at > now() - interval '2 minutes'
    order by id limit 200
  `;
  if (Math.random() < 0.1) {
    await sql`delete from nearby_signals where created_at < now() - interval '5 minutes'`;
    await sql`delete from nearby_peers where last_seen < now() - interval '1 day'`;
  }
  const calls = await incomingCalls(sql, userId).catch(() => []);
  return {
    people,
    offline,
    calls,
    signals: signals.map((row) => ({
      id: Number(row.id),
      from: str(row, "from_user"),
      kind: str(row, "kind"),
      payload: str(row, "payload"),
    })),
  };
}

export async function nearbySend(userId: string, input: { to: string; kind: string; payload: string }) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  if (!KINDS.has(input.kind)) throw new Error("Unknown message.");
  if (typeof input.payload !== "string" || input.payload.length > 32000) throw new Error("Message too large.");
  if (!input.to || input.to === userId) throw new Error("Pick someone else to send to.");
  const room = roomForRequest();

  // Abuse guard: connection setup is chatty, but never hundreds of messages in seconds.
  const recent = await sql<Row>`
    select count(*)::int as n from nearby_signals where from_user = ${userId} and created_at > now() - interval '10 seconds'
  `;
  if (Number(recent[0]?.n ?? 0) > MAX_SIGNALS_PER_10S) throw new Error("Too many requests. Wait a moment and try again.");

  // The recipient must be an active member who has Nearby share open right now.
  const target = await sql<Row>`
    select 1 as ok from nearby_peers p
    join members m on m.user_id = p.user_id and m.status = 'active'
    where p.user_id = ${input.to} and p.last_seen > now() - ${PEER_TTL_SECONDS * 2} * interval '1 second'
  `;
  if (!target[0]) throw new Error("They are offline. Ask them to open Nearby share, then try again.");
  await sql`insert into nearby_signals (room, from_user, to_user, kind, payload) values (${room}, ${userId}, ${input.to}, ${input.kind}, ${input.payload})`;
  return { ok: true };
}

type IceServer = { urls: string | string[]; username?: string; credential?: string };
const STUN: IceServer = { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] };

let cached: { at: number; servers: IceServer[]; relay: boolean } | null = null;
const ICE_CACHE_MS = 60 * 60 * 1000; // credentials live 24h; refresh hourly

/**
 * Connection helpers for the browser. When a TURN relay is configured, people on
 * different networks connect even through strict firewalls; the data stays
 * end-to-end encrypted (DTLS) so the relay only moves opaque packets.
 *
 * Supported: Cloudflare Realtime TURN (CLOUDFLARE_TURN_KEY_ID + CLOUDFLARE_TURN_API_TOKEN)
 * or any TURN server (NEARBY_TURN_URLS, NEARBY_TURN_USERNAME, NEARBY_TURN_CREDENTIAL).
 */
export async function nearbyIce(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  if (cached && Date.now() - cached.at < ICE_CACHE_MS) return { iceServers: cached.servers, relay: cached.relay };

  const servers: IceServer[] = [STUN];
  let relay = false;
  await (await import("./integrations.server")).hydrateSavedKeys();
  const keyId = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_API_TOKEN;
  if (keyId && token) {
    try {
      const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: 86400 }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { iceServers?: IceServer[] };
      for (const entry of body.iceServers ?? []) {
        // Port 53 is blocked by browsers and only delays connection setup.
        const urls = (Array.isArray(entry.urls) ? entry.urls : [entry.urls]).filter((u) => !/:53(\?|$)/.test(u));
        if (!urls.length) continue;
        servers.push({ ...entry, urls });
        if (entry.username) relay = true;
      }
    } catch (err) {
      console.error("[nearby] could not get Cloudflare TURN credentials:", err instanceof Error ? err.message : err);
    }
  }
  const staticUrls = process.env.NEARBY_TURN_URLS?.split(",").map((u) => u.trim()).filter(Boolean);
  if (staticUrls?.length && process.env.NEARBY_TURN_USERNAME && process.env.NEARBY_TURN_CREDENTIAL) {
    servers.push({ urls: staticUrls, username: process.env.NEARBY_TURN_USERNAME, credential: process.env.NEARBY_TURN_CREDENTIAL });
    relay = true;
  }
  // Only cache a good answer, so a temporary Cloudflare hiccup is retried on the next page load.
  const wanted = Boolean((keyId && token) || staticUrls?.length);
  if (!wanted || relay) cached = { at: Date.now(), servers, relay };
  return { iceServers: servers, relay };
}
