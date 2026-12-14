import { db, loadMember, notify, requireActive, str, type Row } from "./kit.server";

/**
 * Video meetings. Media goes peer to peer (mesh WebRTC, fine for small teams);
 * the server only keeps the room list, who is present, ringing invites and the
 * short connection-setup messages.
 */
const PEER_TTL_SECONDS = 15;
const MAX_PEOPLE = 8;
const KINDS = new Set(["offer", "answer", "ice", "bye"]);
const RING_SECONDS = 45;

function code(): string {
  // Readable, hard to guess: abc-defg-hij
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const pick = (n: number) => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
  return `${pick(3)}-${pick(4)}-${pick(3)}`;
}

type Sql = Awaited<ReturnType<typeof db>>;

async function activeMeeting(sql: Sql, id: string) {
  const rows = await sql<Row>`select * from meetings where id = ${id} and ended_at is null limit 1`;
  return rows[0] ?? null;
}

export async function createMeeting(userId: string, input: { title?: string; channelId?: string; invite?: string[] }) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  const id = code();
  const title = (input.title ?? "").trim().slice(0, 80) || `${me.name}'s meeting`;
  let channelId: string | null = null;
  let invitees = (Array.isArray(input.invite) ? input.invite : []).filter((x) => x && x !== userId);
  if (input.channelId) {
    const access = await sql<Row>`select 1 as ok from channel_members where channel_id = ${input.channelId} and user_id = ${userId} limit 1`;
    if (access[0]) {
      channelId = input.channelId;
      const people = await sql<Row>`select user_id from channel_members where channel_id = ${input.channelId} and user_id <> ${userId}`;
      invitees = [...new Set([...invitees, ...people.map((p) => str(p, "user_id"))])];
    }
  }
  await sql`insert into meetings (id, title, host_id, channel_id) values (${id}, ${title}, ${userId}, ${channelId})`;
  for (const invitee of invitees.slice(0, 40)) {
    const target = await loadMember(sql, invitee);
    if (!target || target.status !== "active") continue;
    await sql`insert into meeting_invites (meeting_id, user_id, from_name) values (${id}, ${invitee}, ${me.name}) on conflict do nothing`;
    await notify(sql, invitee, "call", `${me.name} started a meeting`, title, `/meet/${id}`);
  }
  return { id, title };
}

export async function meetingInfo(userId: string, input: { id: string }) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const row = await activeMeeting(sql, String(input.id ?? "").toLowerCase());
  if (!row) return { found: false as const };
  const peers = await sql<Row>`
    select user_id, name from meeting_peers where meeting_id = ${str(row, "id")} and last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second'
  `;
  return {
    found: true as const,
    id: str(row, "id"),
    title: str(row, "title"),
    hostId: str(row, "host_id"),
    people: peers.map((p) => ({ userId: str(p, "user_id"), name: str(p, "name") })),
  };
}

export async function recentMeetings(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select m.id, m.title, m.created_at, m.ended_at, m.host_id,
      (select count(*)::int from meeting_peers p where p.meeting_id = m.id and p.last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second') as live
    from meetings m
    where m.created_at > now() - interval '3 days'
      and (m.host_id = ${userId}
        or exists (select 1 from meeting_invites i where i.meeting_id = m.id and i.user_id = ${userId})
        or exists (select 1 from meeting_peers p where p.meeting_id = m.id and p.user_id = ${userId}))
    order by m.created_at desc limit 20
  `;
  return rows.map((row) => ({
    id: str(row, "id"),
    title: str(row, "title"),
    createdAt: new Date(String(row.created_at)).toISOString(),
    ended: Boolean(row.ended_at),
    live: Number(row.live ?? 0),
    mine: str(row, "host_id") === userId,
  }));
}

export async function meetPoll(userId: string, input: { id: string; after?: number; name?: string }) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  const id = String(input.id ?? "").toLowerCase();
  const meeting = await activeMeeting(sql, id);
  if (!meeting) return { ended: true as const, peers: [], signals: [] };
  const present = await sql<Row>`
    select user_id from meeting_peers where meeting_id = ${id} and user_id <> ${userId} and last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second'
  `;
  const mine = await sql<Row>`select 1 as ok from meeting_peers where meeting_id = ${id} and user_id = ${userId} limit 1`;
  if (!mine[0] && present.length >= MAX_PEOPLE - 1) throw new Error(`This meeting is full (${MAX_PEOPLE} people).`);
  await sql`
    insert into meeting_peers (meeting_id, user_id, name, last_seen) values (${id}, ${userId}, ${me.name}, now())
    on conflict (meeting_id, user_id) do update set last_seen = now(), name = excluded.name
  `;
  await sql`delete from meeting_invites where meeting_id = ${id} and user_id = ${userId}`;
  const peers = await sql<Row>`
    select user_id, name from meeting_peers where meeting_id = ${id} and user_id <> ${userId} and last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second' order by joined_at
  `;
  const after = Number.isFinite(input.after) ? Number(input.after) : 0;
  const signals = await sql<Row>`
    select id, from_user, kind, payload from meeting_signals
    where meeting_id = ${id} and to_user = ${userId} and id > ${after} and created_at > now() - interval '2 minutes'
    order by id limit 300
  `;
  if (Math.random() < 0.05) {
    await sql`delete from meeting_signals where created_at < now() - interval '5 minutes'`;
    // A room nobody has been in for a while is over.
    await sql`
      update meetings set ended_at = now()
      where ended_at is null and created_at < now() - interval '10 minutes'
        and not exists (select 1 from meeting_peers p where p.meeting_id = meetings.id and p.last_seen > now() - interval '2 minutes')
    `;
  }
  return {
    ended: false as const,
    title: str(meeting, "title"),
    hostId: str(meeting, "host_id"),
    peers: peers.map((p) => ({ userId: str(p, "user_id"), name: str(p, "name") })),
    signals: signals.map((s) => ({ id: Number(s.id), from: str(s, "from_user"), kind: str(s, "kind"), payload: str(s, "payload") })),
  };
}

export async function meetSend(userId: string, input: { id: string; to: string; kind: string; payload: string }) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  if (!KINDS.has(input.kind)) throw new Error("Unknown message.");
  if (typeof input.payload !== "string" || input.payload.length > 32000) throw new Error("Message too large.");
  const id = String(input.id ?? "").toLowerCase();
  const target = await sql<Row>`
    select 1 as ok from meeting_peers where meeting_id = ${id} and user_id = ${input.to} and last_seen > now() - ${PEER_TTL_SECONDS * 3} * interval '1 second'
  `;
  const self = await sql<Row>`select 1 as ok from meeting_peers where meeting_id = ${id} and user_id = ${userId}`;
  if (!self[0] || !target[0]) throw new Error("They are not in this meeting.");
  await sql`insert into meeting_signals (meeting_id, from_user, to_user, kind, payload) values (${id}, ${userId}, ${input.to}, ${input.kind}, ${input.payload})`;
  return { ok: true };
}

export async function meetLeave(userId: string, input: { id: string }) {
  const sql = await db();
  const id = String(input.id ?? "").toLowerCase();
  await sql`delete from meeting_peers where meeting_id = ${id} and user_id = ${userId}`;
  const left = await sql<Row>`select 1 as ok from meeting_peers where meeting_id = ${id} and last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second' limit 1`;
  if (!left[0]) await sql`update meetings set ended_at = now() where id = ${id} and ended_at is null`;
  return { ok: true };
}

export async function declineCall(userId: string, input: { id: string }) {
  const sql = await db();
  await sql`delete from meeting_invites where meeting_id = ${String(input.id ?? "").toLowerCase()} and user_id = ${userId}`;
  return { ok: true };
}

/** Ringing invites for the person, used by the always-on presence poll. */
export async function incomingCalls(sql: Sql, userId: string) {
  const rows = await sql<Row>`
    select i.meeting_id, i.from_name, m.title from meeting_invites i
    join meetings m on m.id = i.meeting_id and m.ended_at is null
    where i.user_id = ${userId} and i.created_at > now() - ${RING_SECONDS} * interval '1 second'
    order by i.created_at desc limit 3
  `;
  return rows.map((row) => ({ id: str(row, "meeting_id"), from: str(row, "from_name"), title: str(row, "title") }));
}

