import { Buffer } from "node:buffer";
import { randomBytes } from "node:crypto";
import { channelAccess } from "@/lib/workspace/access";
import { readDeployment } from "@/lib/deploy-policy";
import {
  assertAdmin,
  assertSeeProject,
  assertWrite,
  bool,
  db,
  fileEvent,
  instant,
  loadMember,
  logActivity,
  mapChannel,
  mapDoc,
  mapFile,
  mapFolder,
  notify,
  num,
  requireActive,
  str,
  strOrNull,
  type Row,
} from "./kit.server";
import {
  DOC_CATEGORIES,
  assertAllowedFile,
  canPostAnnouncement,
  canWrite,
  downloadMime,
  isAdmin,
  likePattern,
  parseMentions,
  previewKind,
  uid,
} from "@/lib/workspace/pure";
import type { Member } from "@/lib/workspace/types";
import { copyObject, readObject, removeObject, saveBytes, type StoredObject } from "./storage.server";

const EMOJIS = new Set(["👍", "✅", "👀", "🎉", "🔥", "❤️", "🚀", "🐛"]);

async function memberNames(sql: Awaited<ReturnType<typeof db>>) {
  const rows = await sql<Row>`select user_id, name from members`;
  return new Map(rows.map((row) => [str(row, "user_id"), str(row, "name")]));
}

async function channelMemberIds(sql: Awaited<ReturnType<typeof db>>, ids: string[]) {
  const map = new Map<string, string[]>();
  if (!ids.length) return map;
  const params = ids;
  const clause = ids.map((_, index) => `$${index + 1}`).join(", ");
  const rows = await sql.query<Row>(`select channel_id, user_id from channel_members where channel_id in (${clause})`, params);
  for (const row of rows) {
    const id = str(row, "channel_id");
    map.set(id, [...(map.get(id) ?? []), str(row, "user_id")]);
  }
  return map;
}

export async function listChannels(userId: string, scope?: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select c.*,
      (select count(*)::int from messages m
        where m.channel_id = c.id and m.deleted_at is null and m.user_id <> ${member.userId}
          and m.created_at > coalesce(cm.last_read_at, '1970-01-01'::timestamptz)) as unread,
      (select m.body from messages m where m.channel_id = c.id and m.deleted_at is null order by m.created_at desc limit 1) as last_body,
      (select m.created_at from messages m where m.channel_id = c.id and m.deleted_at is null order by m.created_at desc limit 1) as last_at,
      (select u.name from messages m join members u on u.user_id = m.user_id where m.channel_id = c.id and m.deleted_at is null order by m.created_at desc limit 1) as last_author
    from channels c
    join channel_members cm on cm.channel_id = c.id and cm.user_id = ${member.userId}
    order by c.kind, c.name
  `;
  const ids = rows.map((row) => str(row, "id"));
  const members = await channelMemberIds(sql, ids);
  const names = await memberNames(sql);
  let channels = rows.map((row) => mapChannel(row, members.get(str(row, "id")) ?? [], member.userId, names));
  if (scope === "project") channels = channels.filter((channel) => channel.kind === "project");
  if (scope === "dm") channels = channels.filter((channel) => channel.kind === "dm" || channel.kind === "group");
  if (scope === "channel") channels = channels.filter((channel) => channel.kind === "channel");
  return channels;
}

async function assertChannel(sql: Awaited<ReturnType<typeof db>>, member: Member, channelId: string) {
  const rows = await sql<Row>`select * from channels where id = ${channelId} limit 1`;
  const channel = rows[0];
  if (!channel) throw new Error("Channel not found.");
  const access = await sql<Row>`select 1 as ok from channel_members where channel_id = ${channelId} and user_id = ${member.userId} limit 1`;
  const projectId = strOrNull(channel, "project_id");
  let projectMember = false;
  if (projectId) {
    const see = await sql<Row>`select 1 as ok from project_members where project_id = ${projectId} and user_id = ${member.userId} limit 1`;
    projectMember = Boolean(see[0]);
  }
  const decision = channelAccess({
    alreadyMember: Boolean(access[0]),
    isPrivate: bool(channel, "is_private"),
    projectId,
    projectMember,
    admin: isAdmin(member.role),
  });
  if (decision === "deny") throw new Error("You are not in that conversation.");
  if (decision === "join") {
    await sql`insert into channel_members (channel_id, user_id) values (${channelId}, ${member.userId}) on conflict do nothing`;
  }
  return channel;
}

export async function openChannel(userId: string, channelId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const channel = await assertChannel(sql, member, channelId);
  const messages = await sql<Row>`
    select msg.*, coalesce(m.name, 'Teammate') as author, f.name as file_name
    from messages msg
    left join members m on m.user_id = msg.user_id
    left join files f on f.id = msg.file_id
    where msg.channel_id = ${channelId}
    order by msg.created_at asc
    limit 200
  `;
  const ids = messages.map((row) => str(row, "id"));
  const reactionMap = new Map<string, { emoji: string; userIds: string[] }[]>();
  if (ids.length) {
    const clause = ids.map((_, index) => `$${index + 1}`).join(", ");
    const reactions = await sql.query<Row>(
      `select message_id, emoji, user_id from message_reactions where message_id in (${clause})`,
      ids,
    );
    for (const row of reactions) {
      const messageId = str(row, "message_id");
      const list = reactionMap.get(messageId) ?? [];
      const emoji = str(row, "emoji");
      const found = list.find((item) => item.emoji === emoji);
      if (found) found.userIds.push(str(row, "user_id"));
      else list.push({ emoji, userIds: [str(row, "user_id")] });
      reactionMap.set(messageId, list);
    }
  }
  const typing = await sql<Row>`
    select t.user_id, m.name from typing t join members m on m.user_id = t.user_id
    where t.channel_id = ${channelId} and t.user_id <> ${member.userId} and t.updated_at > now() - interval '4 seconds'
  `;
  const people = await sql<Row>`
    select m.user_id, m.name, m.last_active_at from channel_members cm
    join members m on m.user_id = cm.user_id where cm.channel_id = ${channelId}
  `;
  await sql`update channel_members set last_read_at = now() where channel_id = ${channelId} and user_id = ${member.userId}`;
  const names = await memberNames(sql);
  const memberIds = people.map((row) => str(row, "user_id"));
  return {
    channel: mapChannel(channel, memberIds, member.userId, names),
    messages: messages.map((row) => ({
      id: str(row, "id"),
      channelId,
      userId: str(row, "user_id"),
      author: str(row, "author"),
      body: row.deleted_at ? "" : str(row, "body"),
      replyToId: strOrNull(row, "reply_to_id"),
      fileId: strOrNull(row, "file_id"),
      fileName: strOrNull(row, "file_name"),
      pinned: bool(row, "pinned"),
      editedAt: row.edited_at == null ? null : instant(row.edited_at),
      deleted: row.deleted_at != null,
      createdAt: instant(row.created_at),
      reactions: reactionMap.get(str(row, "id")) ?? [],
    })),
    typing: typing.map((row) => ({ userId: str(row, "user_id"), name: str(row, "name") })),
    people: people.map((row) => ({
      userId: str(row, "user_id"),
      name: str(row, "name"),
      online: row.last_active_at != null && Date.now() - new Date(instant(row.last_active_at)).getTime() < 70000,
    })),
  };
}

export async function syncChannel(userId: string, channelId: string, after?: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  await assertChannel(sql, member, channelId);
  await sql`update members set last_active_at = now() where user_id = ${member.userId}`;
  const cursor = after && !Number.isNaN(Date.parse(after)) ? new Date(after).toISOString() : "1970-01-01T00:00:00.000Z";
  const messages = await sql<Row>`
    select msg.*, coalesce(m.name, 'Teammate') as author, f.name as file_name
    from messages msg
    left join members m on m.user_id = msg.user_id
    left join files f on f.id = msg.file_id
    where msg.channel_id = ${channelId} and msg.created_at > ${cursor}::timestamptz
    order by msg.created_at asc
    limit 100
  `;
  const typing = await sql<Row>`
    select t.user_id, m.name from typing t join members m on m.user_id = t.user_id
    where t.channel_id = ${channelId} and t.user_id <> ${member.userId} and t.updated_at > now() - interval '4 seconds'
  `;
  const stamp = await sql<Row>`
    select
      (select count(*)::int from messages where channel_id = ${channelId}) as messages,
      (select count(*)::int from message_reactions r join messages m on m.id = r.message_id where m.channel_id = ${channelId}) as reactions
  `;
  await sql`update channel_members set last_read_at = now() where channel_id = ${channelId} and user_id = ${member.userId}`;
  return {
    messages: messages.map((row) => ({
      id: str(row, "id"),
      channelId,
      userId: str(row, "user_id"),
      author: str(row, "author"),
      body: row.deleted_at ? "" : str(row, "body"),
      replyToId: strOrNull(row, "reply_to_id"),
      fileId: strOrNull(row, "file_id"),
      fileName: strOrNull(row, "file_name"),
      pinned: bool(row, "pinned"),
      editedAt: row.edited_at == null ? null : instant(row.edited_at),
      deleted: row.deleted_at != null,
      createdAt: instant(row.created_at),
      reactions: [] as { emoji: string; userIds: string[] }[],
    })),
    typing: typing.map((row) => ({ userId: str(row, "user_id"), name: str(row, "name") })),
    fingerprint: `${num(stamp[0] ?? {}, "messages")}:${num(stamp[0] ?? {}, "reactions")}`,
    serverTime: new Date().toISOString(),
  };
}

export async function createChannel(userId: string, input: { name: string; description?: string; isPrivate?: boolean; projectId?: string; memberIds?: string[] }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const name = input.name.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  if (!name) throw new Error("Channel name is required.");
  if (input.projectId) await assertSeeProject(sql, member, input.projectId);
  const clash = await sql<Row>`select id from channels where name = ${name} limit 1`;
  if (clash[0]) throw new Error("A channel with that name already exists.");
  const id = uid("chn");
  const isPrivate = Boolean(input.isPrivate) || Boolean(input.projectId);
  await sql`
    insert into channels (id, name, kind, project_id, description, is_private, created_by)
    values (${id}, ${name}, ${input.projectId ? "project" : "channel"}, ${input.projectId ?? null}, ${(input.description ?? "").slice(0, 240)}, ${isPrivate}, ${member.userId})
  `;
  const people = new Set<string>([member.userId]);
  if (input.projectId) {
    const allowed = await sql<Row>`select user_id from project_members where project_id = ${input.projectId}`;
    const allowedIds = new Set(allowed.map((row) => str(row, "user_id")));
    if (!allowedIds.has(member.userId) && !isAdmin(member.role)) throw new Error("You are not on that project.");
    for (const personId of allowedIds) people.add(personId);
  } else if (!isPrivate) {
    const all = await sql<Row>`select user_id from members where status = 'active'`;
    for (const person of all) people.add(str(person, "user_id"));
  } else {
    for (const personId of input.memberIds ?? []) people.add(personId);
  }
  for (const personId of people) {
    await sql`insert into channel_members (channel_id, user_id) values (${id}, ${personId}) on conflict do nothing`;
  }
  await logActivity(sql, member.userId, "channel.create", "channel", id, `#${name}`, input.projectId ?? null);
  return openChannel(userId, id);
}

export async function createDm(userId: string, input: { userIds: string[]; name?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const others = [...new Set(input.userIds.filter((id) => id && id !== member.userId))];
  if (!others.length) throw new Error("Choose someone to message.");
  for (const other of others) {
    const exists = await sql<Row>`select user_id from members where user_id = ${other} and status = 'active' limit 1`;
    if (!exists[0]) throw new Error("That teammate is not active.");
  }
  if (others.length === 1) {
    const other = others[0];
    const found = await sql<Row>`
      select c.id from channels c
      where c.kind = 'dm'
        and exists (select 1 from channel_members a where a.channel_id = c.id and a.user_id = ${member.userId})
        and exists (select 1 from channel_members b where b.channel_id = c.id and b.user_id = ${other})
        and (select count(*) from channel_members x where x.channel_id = c.id) = 2
      limit 1
    `;
    if (found[0]) return openChannel(userId, str(found[0], "id"));
  }
  const id = uid("chn");
  const kind = others.length === 1 ? "dm" : "group";
  const name = kind === "dm" ? `dm-${id.slice(-6)}` : (input.name ?? "Group").trim().slice(0, 60) || "Group";
  await sql`
    insert into channels (id, name, kind, description, is_private, created_by)
    values (${id}, ${name}, ${kind}, ${""}, true, ${member.userId})
  `;
  for (const personId of [member.userId, ...others]) {
    await sql`insert into channel_members (channel_id, user_id) values (${id}, ${personId})`;
  }
  return openChannel(userId, id);
}

async function mentionTargets(sql: Awaited<ReturnType<typeof db>>, body: string) {
  const rows = await sql<Row>`select user_id, name, notify_mentions from members where status = 'active'`;
  const tokens = new Set(parseMentions(body));
  const hits: string[] = [];
  if (tokens.has("all") || tokens.has("channel")) {
    return rows.map((row) => str(row, "user_id"));
  }
  for (const row of rows) {
    const key = str(row, "name").toLowerCase().replace(/\s+/g, "");
    if (tokens.has(key) && bool(row, "notify_mentions")) hits.push(str(row, "user_id"));
  }
  return hits;
}

export async function sendMessage(userId: string, input: { channelId: string; body: string; replyToId?: string; fileId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const channel = await assertChannel(sql, member, input.channelId);
  if (str(channel, "name") === "announcements" && !canPostAnnouncement(member.role)) {
    throw new Error("Only administrators and project managers can post announcements.");
  }
  const body = input.body.trim().slice(0, 4000);
  if (!body && !input.fileId) throw new Error("Message is empty.");
  const id = uid("msg");
  await sql`
    insert into messages (id, channel_id, user_id, body, reply_to_id, file_id)
    values (${id}, ${input.channelId}, ${member.userId}, ${body}, ${input.replyToId ?? null}, ${input.fileId ?? null})
  `;
  const targets = new Set(await mentionTargets(sql, body));
  if (str(channel, "kind") === "dm" || str(channel, "kind") === "group") {
    const people = await sql<Row>`select user_id from channel_members where channel_id = ${input.channelId}`;
    for (const person of people) targets.add(str(person, "user_id"));
  }
  for (const target of targets) {
    if (target === member.userId) continue;
    await notify(sql, target, "chat", `${member.name} in ${str(channel, "name")}`, body.slice(0, 160) || "Shared a file", `/chat/${input.channelId}`);
  }
  return openChannel(userId, input.channelId);
}

export async function editMessage(userId: string, input: { messageId: string; body: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const rows = await sql<Row>`select * from messages where id = ${input.messageId} and deleted_at is null limit 1`;
  if (!rows[0]) throw new Error("Message not found.");
  if (str(rows[0], "user_id") !== member.userId && !isAdmin(member.role)) throw new Error("You can only edit your own messages.");
  const body = input.body.trim().slice(0, 4000);
  if (!body) throw new Error("Message is empty.");
  await sql`update messages set body = ${body}, edited_at = now() where id = ${input.messageId}`;
  await logActivity(sql, member.userId, "message.edit", "message", input.messageId, "Edited a message");
  return openChannel(userId, str(rows[0], "channel_id"));
}

export async function deleteMessage(userId: string, messageId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const rows = await sql<Row>`select * from messages where id = ${messageId} limit 1`;
  if (!rows[0]) throw new Error("Message not found.");
  if (str(rows[0], "user_id") !== member.userId && !isAdmin(member.role)) throw new Error("You can only delete your own messages.");
  await sql`update messages set deleted_at = now() where id = ${messageId}`;
  await logActivity(sql, member.userId, "message.delete", "message", messageId, `Deleted message: ${str(rows[0], "body").slice(0, 140)}`);
  return openChannel(userId, str(rows[0], "channel_id"));
}

export async function reactMessage(userId: string, input: { messageId: string; emoji: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  if (!EMOJIS.has(input.emoji)) throw new Error("That reaction is not available.");
  const rows = await sql<Row>`select channel_id from messages where id = ${input.messageId} and deleted_at is null limit 1`;
  if (!rows[0]) throw new Error("Message not found.");
  await assertChannel(sql, member, str(rows[0], "channel_id"));
  const existing = await sql<Row>`select 1 as ok from message_reactions where message_id = ${input.messageId} and user_id = ${member.userId} and emoji = ${input.emoji}`;
  if (existing[0]) {
    await sql`delete from message_reactions where message_id = ${input.messageId} and user_id = ${member.userId} and emoji = ${input.emoji}`;
  } else {
    await sql`insert into message_reactions (message_id, user_id, emoji) values (${input.messageId}, ${member.userId}, ${input.emoji})`;
  }
  return openChannel(userId, str(rows[0], "channel_id"));
}

export async function pinMessage(userId: string, messageId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  if (!canPostAnnouncement(member.role) && !isAdmin(member.role)) {
    assertWrite(member);
  }
  const rows = await sql<Row>`select * from messages where id = ${messageId} limit 1`;
  if (!rows[0]) throw new Error("Message not found.");
  await assertChannel(sql, member, str(rows[0], "channel_id"));
  await sql`update messages set pinned = not pinned where id = ${messageId}`;
  return openChannel(userId, str(rows[0], "channel_id"));
}

export async function pulseTyping(userId: string, channelId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  await assertChannel(sql, member, channelId);
  await sql`
    insert into typing (channel_id, user_id, updated_at) values (${channelId}, ${member.userId}, now())
    on conflict (channel_id, user_id) do update set updated_at = now()
  `;
  return { ok: true };
}

async function canSeeFile(sql: Awaited<ReturnType<typeof db>>, member: Member, row: Row) {
  if (isAdmin(member.role)) return true;
  if (str(row, "owner_id") === member.userId) return true;
  const grant = await sql<Row>`select 1 as ok from file_grants where file_id = ${str(row, "id")} and user_id = ${member.userId} limit 1`;
  if (grant[0]) return true;
  const projectId = strOrNull(row, "project_id");
  if (projectId) {
    const see = await sql<Row>`select 1 as ok from project_members where project_id = ${projectId} and user_id = ${member.userId} limit 1`;
    if (see[0]) return true;
  }
  return false;
}

const FILE_META = `f.id, f.folder_id, f.project_id, f.name, f.mime, f.size_bytes, f.owner_id, coalesce(m.name,'') as owner_name, f.starred, f.version, f.trashed_at, f.updated_at`;

export async function listFiles(userId: string, input: { folderId?: string; view?: string; projectId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const view = input.view || "browse";
  if (view === "activity") {
    const rows = await sql<Row>`
      select fa.*, coalesce(m.name, '') as actor, coalesce(f.name, '') as file_name
      from file_activity fa
      left join members m on m.user_id = fa.user_id
      left join files f on f.id = fa.file_id
      where ${isAdmin(member.role)}
         or fa.user_id = ${member.userId}
         or f.owner_id = ${member.userId}
         or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = ${member.userId})
         or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = ${member.userId})
      order by fa.created_at desc limit 40
    `;
    return {
      folders: [],
      files: [],
      crumbs: [],
      activity: rows.map((row) => ({
        id: str(row, "id"),
        action: str(row, "action"),
        detail: str(row, "detail"),
        actor: str(row, "actor"),
        actorId: str(row, "user_id"),
        fileName: str(row, "file_name"),
        fileId: strOrNull(row, "file_id"),
        createdAt: instant(row.created_at),
      })),
    };
  }
  let fileWhere = "f.trashed_at is null";
  const params: unknown[] = [];
  if (view === "trash") fileWhere = isAdmin(member.role) ? "f.trashed_at is not null" : "f.trashed_at is not null and f.owner_id = $1";
  if (view === "trash" && !isAdmin(member.role)) params.push(member.userId);
  if (view === "starred") {
    params.push(member.userId, isAdmin(member.role));
    fileWhere += ` and f.starred = true and (f.owner_id = $1 or $2::boolean or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1) or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $1))`;
  }
  if (view === "recent") {
    fileWhere += " and (f.owner_id = $1 or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1) or $2::boolean)";
    params.push(member.userId, isAdmin(member.role));
  }
  if (view === "shared") {
    fileWhere += " and exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1)";
    params.push(member.userId);
  }
  if (view === "browse") {
    if (input.folderId) {
      params.push(input.folderId);
      fileWhere += ` and f.folder_id = $${params.length}`;
    } else fileWhere += " and f.folder_id is null";
    if (input.projectId) {
      params.push(input.projectId);
      fileWhere += ` and f.project_id = $${params.length}`;
    }
    if (!isAdmin(member.role)) {
      params.push(member.userId);
      const idx = params.length;
      fileWhere += ` and (f.owner_id = $${idx} or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $${idx}) or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $${idx}))`;
    }
  }
  const files = await sql.query<Row>(
    `select ${FILE_META} from files f left join members m on m.user_id = f.owner_id where ${fileWhere} order by f.updated_at desc limit 200`,
    params,
  );
  let folders: Row[] = [];
  if (view === "browse") {
    const folderParams: unknown[] = [];
    let folderWhere = input.folderId ? "parent_id = $1" : "parent_id is null";
    if (input.folderId) folderParams.push(input.folderId);
    folderWhere += " and trashed_at is null";
    if (!isAdmin(member.role)) {
      folderParams.push(member.userId);
      folderWhere += ` and (owner_id = $${folderParams.length} or project_id in (select project_id from project_members where user_id = $${folderParams.length}))`;
    }
    folders = await sql.query<Row>(`select * from folders where ${folderWhere} order by name`, folderParams);
  }
  const crumbs: { id: string | null; name: string }[] = [{ id: null, name: "Files" }];
  if (input.folderId && view === "browse") {
    const all = await sql<Row>`select id, parent_id, name from folders`;
    const byId = new Map(all.map((row) => [str(row, "id"), row]));
    const chain: { id: string; name: string }[] = [];
    let cursor: string | null = input.folderId;
    const guard = new Set<string>();
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor);
      const row = byId.get(cursor);
      if (!row) break;
      chain.push({ id: cursor, name: str(row, "name") });
      cursor = strOrNull(row, "parent_id");
    }
    crumbs.push(...chain.reverse());
  }
  return {
    folders: folders.map(mapFolder),
    files: files.map(mapFile),
    crumbs,
    activity: [],
  };
}

export async function createFolder(userId: string, input: { name: string; parentId?: string; projectId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const name = input.name.trim().replace(/[\\/]/g, "").slice(0, 80);
  if (!name || name === "." || name === "..") throw new Error("Folder name is invalid.");
  if (input.projectId) await assertSeeProject(sql, member, input.projectId);
  const id = uid("fld");
  await sql`
    insert into folders (id, parent_id, name, project_id, owner_id)
    values (${id}, ${input.parentId ?? null}, ${name}, ${input.projectId ?? null}, ${member.userId})
  `;
  await fileEvent(sql, null, member.userId, "folder", `Created folder ${name}`);
  return { id };
}

async function usedBytes(sql: Awaited<ReturnType<typeof db>>) {
  const rows = await sql<Row>`select coalesce(sum(size_bytes), 0) as n from files where trashed_at is null`;
  return num(rows[0] ?? {}, "n");
}

async function assertUploadAllowed(
  sql: Awaited<ReturnType<typeof db>>,
  member: Member,
  input: { name: string; size: number; projectId?: string; taskId?: string },
) {
  assertWrite(member);
  assertAllowedFile(input.name);
  const limit = readDeployment().uploadBytes;
  if (!Number.isFinite(input.size) || input.size <= 0) throw new Error("The file is empty.");
  if (input.size > limit) {
    const mb = Math.round(limit / (1024 * 1024));
    throw new Error(
      readDeployment().driver === "database"
        ? `This hosted copy stores files in the database and limits each file to ${mb} MB. The office server stores larger files on disk.`
        : `Files are limited to ${mb} MB. An administrator can lower this with MAX_UPLOAD_BYTES.`,
    );
  }
  if (input.projectId) await assertSeeProject(sql, member, input.projectId);
  if (input.taskId) {
    const task = await sql<Row>`select project_id from tasks where id = ${input.taskId} limit 1`;
    if (!task[0]) throw new Error("Task not found.");
    const projectId = str(task[0], "project_id");
    await assertSeeProject(sql, member, projectId);
    if (input.projectId && input.projectId !== projectId) throw new Error("That task is not in this project.");
  }
  const quotaRows = await sql<Row>`select storage_quota_bytes from workspace_settings where id = 1`;
  const quota = num(quotaRows[0] ?? { storage_quota_bytes: 5368709120 }, "storage_quota_bytes");
  if ((await usedBytes(sql)) + input.size > quota) throw new Error("Storage quota is full. Ask an administrator to raise it or empty trash.");
}

export async function prepareUpload(userId: string, input: { name: string; size: number; projectId?: string; taskId?: string; folderId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  await assertUploadAllowed(sql, member, input);
  return { ok: true };
}

async function snapshotFile(sql: Awaited<ReturnType<typeof db>>, row: Row, userId: string) {
  const versionId = uid("ver");
  const current = {
    driver: str(row, "storage_driver") || "database",
    key: str(row, "storage_key"),
    content: str(row, "content"),
  };
  const copied = current.key || current.content ? await copyObject(current, "files", versionId) : { driver: "database" as const, key: "", sha256: "", size: 0, content: "" };
  await sql`
    insert into file_versions (id, file_id, version, name, mime, size_bytes, content, user_id, sha256, storage_key, storage_driver)
    values (
      ${versionId}, ${str(row, "id")}, ${num(row, "version") || 1}, ${str(row, "name")}, ${str(row, "mime")},
      ${num(row, "size_bytes")}, ${copied.content}, ${userId}, ${copied.sha256 || str(row, "sha256")}, ${copied.key}, ${copied.driver}
    )
  `;
}

export async function commitStoredFile(
  userId: string,
  input: {
    name: string;
    mime: string;
    folderId?: string;
    projectId?: string;
    taskId?: string;
    replaceId?: string;
    stored: StoredObject;
  },
) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const name = assertAllowedFile(input.name);
  await assertUploadAllowed(sql, member, { name, size: input.stored.size, projectId: input.projectId, taskId: input.taskId });
  const mime = (input.mime || "application/octet-stream").slice(0, 120);
  if (input.replaceId) {
    const current = await sql<Row>`select * from files where id = ${input.replaceId} limit 1`;
    if (!current[0]) throw new Error("File not found.");
    if (!(await canSeeFile(sql, member, current[0]))) throw new Error("You cannot update that file.");
    await snapshotFile(sql, current[0], member.userId);
    const version = num(current[0], "version") || 1;
    await sql`
      update files set name = ${name}, mime = ${mime}, size_bytes = ${input.stored.size}, content = ${input.stored.content},
        sha256 = ${input.stored.sha256}, storage_key = ${input.stored.key}, storage_driver = ${input.stored.driver},
        version = ${version + 1}, updated_at = now(), trashed_at = null
      where id = ${input.replaceId}
    `;
    if (input.stored.driver === "filesystem" && str(current[0], "storage_key") && str(current[0], "storage_key") !== input.stored.key) {
      await removeObject({ driver: "filesystem", key: str(current[0], "storage_key") });
    }
    // The previous version was copied to its own object by snapshotFile, so the replaced cPanel object is no longer referenced.
    if (str(current[0], "storage_driver") === "cpanel" && str(current[0], "storage_key") && str(current[0], "storage_key") !== input.stored.key) {
      await removeObject({ driver: "cpanel", key: str(current[0], "storage_key") }).catch((error) =>
        console.warn("[storage] could not remove replaced cPanel object:", error instanceof Error ? error.message : error),
      );
    }
    await fileEvent(sql, input.replaceId, member.userId, "version", `Uploaded version ${version + 1} of ${name}`);
    return { id: input.replaceId };
  }
  const id = uid("fil");
  await sql`
    insert into files (id, folder_id, project_id, name, mime, size_bytes, content, owner_id, sha256, storage_key, storage_driver)
    values (
      ${id}, ${input.folderId ?? null}, ${input.projectId ?? null}, ${name}, ${mime}, ${input.stored.size},
      ${input.stored.content}, ${member.userId}, ${input.stored.sha256}, ${input.stored.key}, ${input.stored.driver}
    )
  `;
  if (input.taskId) {
    await sql`insert into task_files (task_id, file_id) values (${input.taskId}, ${id}) on conflict do nothing`;
  }
  await fileEvent(sql, id, member.userId, "upload", name);
  await logActivity(sql, member.userId, "file.upload", "file", id, name, input.projectId ?? null);
  return { id };
}

export async function uploadFile(userId: string, input: { name: string; mime: string; base64: string; folderId?: string; projectId?: string; taskId?: string; replaceId?: string }) {
  const compact = input.base64.replace(/\s/g, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) throw new Error("Upload payload is not valid.");
  const bytes = Buffer.from(compact, "base64");
  await prepareUpload(userId, {
    name: input.name,
    size: bytes.length,
    folderId: input.folderId,
    projectId: input.projectId,
    taskId: input.taskId,
  });
  const category = input.taskId ? "attachments" : "files";
  const stored = await saveBytes(category, uid("obj"), bytes);
  try {
    return await commitStoredFile(userId, {
      name: input.name,
      mime: input.mime,
      folderId: input.folderId,
      projectId: input.projectId,
      taskId: input.taskId,
      replaceId: input.replaceId,
      stored,
    });
  } catch (error) {
    // A rejected commit (no access, over quota) must not leave an untracked object on the cPanel server.
    if (stored.driver === "cpanel") await removeObject(stored).catch(() => undefined);
    throw error;
  }
}

export async function readFile(userId: string, id: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select f.*, coalesce(m.name,'') as owner_name from files f left join members m on m.user_id = f.owner_id where f.id = ${id} limit 1`;
  if (!rows[0]) throw new Error("File not found.");
  if (!(await canSeeFile(sql, member, rows[0]))) throw new Error("You do not have access to that file.");
  const item = mapFile(rows[0]);
  const driver = str(rows[0], "storage_driver") || "database";
  const stored = { driver, key: str(rows[0], "storage_key"), content: str(rows[0], "content") };
  const kind = previewKind(item.name, item.mime);
  let text = "";
  let content = "";
  if (kind === "text" || (kind === "image" && item.sizeBytes > 0 && item.sizeBytes <= 1_500_000)) {
    const bytes = await readObject(stored);
    if (kind === "text") text = bytes.toString("utf8").slice(0, 100_000);
    if (kind === "image") content = bytes.toString("base64");
  }
  const versions = await sql<Row>`select id, version, name, size_bytes, created_at, user_id from file_versions where file_id = ${id} order by version desc`;
  const shares = await sql<Row>`select id, token, expires_at, created_at from file_shares where file_id = ${id} and created_by = ${member.userId}`;
  await fileEvent(sql, id, member.userId, "open", item.name);
  return {
    file: item,
    content,
    mime: downloadMime(item.name, item.mime),
    preview: kind,
    text,
    sha256: str(rows[0], "sha256"),
    downloadPath: `/api/files/content?id=${encodeURIComponent(id)}`,
    versions: versions.map((row) => ({
      id: str(row, "id"),
      version: num(row, "version"),
      name: str(row, "name"),
      sizeBytes: num(row, "size_bytes"),
      createdAt: instant(row.created_at),
    })),
    shares: isAdmin(member.role) || item.ownerId === member.userId
      ? shares.map((row) => ({ id: str(row, "id"), token: str(row, "token"), expiresAt: row.expires_at ? instant(row.expires_at) : null }))
      : [],
  };
}

export async function loadDownloadable(userId: string, id: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select * from files where id = ${id} limit 1`;
  if (!rows[0]) throw new Error("File not found.");
  if (!(await canSeeFile(sql, member, rows[0]))) throw new Error("You do not have access to that file.");
  if (rows[0].trashed_at) throw new Error("That file is in the trash.");
  await fileEvent(sql, id, member.userId, "download", str(rows[0], "name"));
  return {
    name: str(rows[0], "name"),
    mime: downloadMime(str(rows[0], "name"), str(rows[0], "mime")),
    driver: str(rows[0], "storage_driver") || "database",
    key: str(rows[0], "storage_key"),
    content: str(rows[0], "content"),
  };
}

export async function fileAction(userId: string, input: { id: string; action: string; name?: string; folderId?: string | null; versionId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select * from files where id = ${input.id} limit 1`;
  if (!rows[0] && input.action !== "empty-trash") throw new Error("File not found.");
  if (rows[0] && !(await canSeeFile(sql, member, rows[0]))) throw new Error("You do not have access to that file.");
  if (!canWrite(member.role) && input.action !== "star") throw new Error("Your role is read-only.");
  if (input.action === "rename" && rows[0]) {
    const name = assertAllowedFile(input.name ?? "");
    await sql`update files set name = ${name}, updated_at = now() where id = ${input.id}`;
    await fileEvent(sql, input.id, member.userId, "rename", name);
  } else if (input.action === "move" && rows[0]) {
    await sql`update files set folder_id = ${input.folderId ?? null}, updated_at = now() where id = ${input.id}`;
    await fileEvent(sql, input.id, member.userId, "move", str(rows[0], "name"));
  } else if (input.action === "copy" && rows[0]) {
    const id = uid("fil");
    const stored = await copyObject(
      { driver: str(rows[0], "storage_driver") || "database", key: str(rows[0], "storage_key"), content: str(rows[0], "content") },
      "files",
      id,
    );
    await sql`
      insert into files (id, folder_id, project_id, name, mime, size_bytes, content, owner_id, sha256, storage_key, storage_driver)
      values (
        ${id}, ${strOrNull(rows[0], "folder_id")}, ${strOrNull(rows[0], "project_id")}, ${"Copy of " + str(rows[0], "name")},
        ${str(rows[0], "mime")}, ${stored.size}, ${stored.content}, ${member.userId}, ${stored.sha256}, ${stored.key}, ${stored.driver}
      )
    `;
    await fileEvent(sql, id, member.userId, "copy", str(rows[0], "name"));
    return { id };
  } else if (input.action === "star" && rows[0]) {
    await sql`update files set starred = not starred where id = ${input.id}`;
  } else if (input.action === "trash" && rows[0]) {
    await sql`update files set trashed_at = now() where id = ${input.id}`;
    await fileEvent(sql, input.id, member.userId, "trash", str(rows[0], "name"));
  } else if (input.action === "restore" && rows[0]) {
    await sql`update files set trashed_at = null where id = ${input.id}`;
    await fileEvent(sql, input.id, member.userId, "restore", str(rows[0], "name"));
  } else if (input.action === "destroy" && rows[0]) {
    if (!isAdmin(member.role) && str(rows[0], "owner_id") !== member.userId) throw new Error("You cannot permanently delete this file.");
    const versions = await sql<Row>`select storage_key, storage_driver from file_versions where file_id = ${input.id}`;
    await removeObject({ driver: str(rows[0], "storage_driver"), key: str(rows[0], "storage_key") });
    for (const version of versions) await removeObject({ driver: str(version, "storage_driver"), key: str(version, "storage_key") });
    await sql`delete from files where id = ${input.id}`;
    await fileEvent(sql, null, member.userId, "destroy", str(rows[0], "name"));
  } else if (input.action === "restore-version" && input.versionId && rows[0]) {
    const version = await sql<Row>`select * from file_versions where id = ${input.versionId} and file_id = ${input.id} limit 1`;
    if (!version[0]) throw new Error("Version not found.");
    await snapshotFile(sql, rows[0], member.userId);
    const currentVersion = num(rows[0], "version") || 1;
    const restored = await copyObject(
      { driver: str(version[0], "storage_driver") || "database", key: str(version[0], "storage_key"), content: str(version[0], "content") },
      "files",
      uid("obj"),
    );
    await sql`
      update files set name = ${str(version[0], "name")}, mime = ${str(version[0], "mime")}, size_bytes = ${restored.size},
        content = ${restored.content}, sha256 = ${restored.sha256}, storage_key = ${restored.key}, storage_driver = ${restored.driver},
        version = ${currentVersion + 1}, updated_at = now()
      where id = ${input.id}
    `;
    // snapshotFile kept the displaced content as its own version object, so the old cPanel object is no longer referenced.
    if (str(rows[0], "storage_driver") === "cpanel" && str(rows[0], "storage_key") && str(rows[0], "storage_key") !== restored.key) {
      await removeObject({ driver: "cpanel", key: str(rows[0], "storage_key") }).catch((error) =>
        console.warn("[storage] could not remove displaced cPanel object:", error instanceof Error ? error.message : error),
      );
    }
    await fileEvent(sql, input.id, member.userId, "restore-version", `Restored version ${num(version[0], "version")}`);
  } else if (input.action === "empty-trash") {
    assertAdmin(member);
    const trashed = await sql<Row>`select id, storage_key, storage_driver from files where trashed_at is not null`;
    for (const file of trashed) {
      const versions = await sql<Row>`select storage_key, storage_driver from file_versions where file_id = ${str(file, "id")}`;
      await removeObject({ driver: str(file, "storage_driver"), key: str(file, "storage_key") });
      for (const version of versions) await removeObject({ driver: str(version, "storage_driver"), key: str(version, "storage_key") });
    }
    await sql`delete from files where trashed_at is not null`;
    await fileEvent(sql, null, member.userId, "empty-trash", "Emptied trash");
  } else throw new Error("Unknown file action.");
  return { ok: true };
}

export async function grantFile(userId: string, input: { fileId: string; userId: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const rows = await sql<Row>`select * from files where id = ${input.fileId} limit 1`;
  if (!rows[0]) throw new Error("File not found.");
  if (str(rows[0], "owner_id") !== member.userId && !isAdmin(member.role)) throw new Error("Only the owner can share this file.");
  await sql`
    insert into file_grants (file_id, user_id, granted_by) values (${input.fileId}, ${input.userId}, ${member.userId})
    on conflict (file_id, user_id) do nothing
  `;
  const prefs = await sql<Row>`select notify_files, name from members where user_id = ${input.userId}`;
  if (!prefs[0] || bool(prefs[0], "notify_files")) {
    await notify(sql, input.userId, "file", "A file was shared with you", str(rows[0], "name"), `/files/${input.fileId}`);
  }
  await fileEvent(sql, input.fileId, member.userId, "share", `Shared with ${prefs[0] ? str(prefs[0], "name") : "a teammate"}`);
  return { ok: true };
}

export async function createShare(userId: string, input: { fileId: string; days?: number }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const rows = await sql<Row>`select * from files where id = ${input.fileId} limit 1`;
  if (!rows[0]) throw new Error("File not found.");
  if (!(await canSeeFile(sql, member, rows[0]))) throw new Error("You do not have access to that file.");
  const token = randomBytes(24).toString("hex");
  const days = Math.max(1, Math.min(30, Math.round(input.days ?? 7)));
  const id = uid("shr");
  await sql`
    insert into file_shares (id, file_id, token, created_by, expires_at)
    values (${id}, ${input.fileId}, ${token}, ${member.userId}, now() + (${days} * interval '1 day'))
  `;
  await fileEvent(sql, input.fileId, member.userId, "link", `Share link expires in ${days} days`);
  return { token, days };
}

export async function revokeShare(userId: string, id: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  await sql`delete from file_shares where id = ${id} and (created_by = ${member.userId} or ${isAdmin(member.role)})`;
  return { ok: true };
}

export async function openShare(userId: string, token: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select s.file_id, s.expires_at, f.* from file_shares s join files f on f.id = s.file_id
    where s.token = ${token} limit 1
  `;
  if (!rows[0]) throw new Error("Share link is not valid.");
  if (rows[0].expires_at && new Date(instant(rows[0].expires_at)).getTime() < Date.now()) {
    throw new Error("Share link has expired.");
  }
  if (rows[0].trashed_at) throw new Error("That file is in the trash.");
  await fileEvent(sql, str(rows[0], "id"), member.userId, "download-link", str(rows[0], "name"));
  const size = num(rows[0], "size_bytes");
  const driver = str(rows[0], "storage_driver") || "database";
  let content = str(rows[0], "content");
  if (size > 0 && size <= 1_500_000 && (driver === "filesystem" || !content)) {
    const bytes = await readObject({ driver, key: str(rows[0], "storage_key"), content });
    content = bytes.toString("base64");
  }
  if (size > 1_500_000) content = "";
  return {
    name: str(rows[0], "name"),
    mime: downloadMime(str(rows[0], "name"), str(rows[0], "mime")),
    content,
    fileId: str(rows[0], "id"),
  };
}

async function canSeeDoc(sql: Awaited<ReturnType<typeof db>>, member: Member, projectId: string | null) {
  if (!projectId) return true;
  if (isAdmin(member.role)) return true;
  const rows = await sql<Row>`select 1 as ok from project_members where project_id = ${projectId} and user_id = ${member.userId} limit 1`;
  return rows.length > 0;
}

export async function listDocs(userId: string, input: { category?: string; projectId?: string; q?: string; parentId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const params: unknown[] = [];
  let where = "true";
  if (input.category && (DOC_CATEGORIES as readonly string[]).includes(input.category)) {
    params.push(input.category);
    where += ` and d.category = $${params.length}`;
  }
  if (input.projectId) {
    params.push(input.projectId);
    where += ` and d.project_id = $${params.length}`;
  }
  if (input.parentId) {
    params.push(input.parentId);
    where += ` and d.parent_id = $${params.length}`;
  }
  if (input.q && input.q.trim().length >= 2) {
    params.push(likePattern(input.q.trim()));
    where += ` and (d.title ilike $${params.length} or d.body ilike $${params.length})`;
  }
  if (!isAdmin(member.role)) {
    params.push(member.userId);
    where += ` and (d.project_id is null or d.project_id in (select project_id from project_members where user_id = $${params.length}))`;
  }
  const rows = await sql.query<Row>(
    `select d.id, d.project_id, d.parent_id, d.title, d.category, d.owner_id, d.starred, d.updated_at, coalesce(m.name,'') as owner_name
     from documents d left join members m on m.user_id = d.owner_id
     where ${where} order by d.updated_at desc limit 100`,
    params,
  );
  return rows.map((row) => mapDoc(row, false));
}

export async function getDoc(userId: string, id: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select d.*, coalesce(m.name,'') as owner_name from documents d
    left join members m on m.user_id = d.owner_id where d.id = ${id} limit 1
  `;
  if (!rows[0]) throw new Error("Document not found.");
  if (!(await canSeeDoc(sql, member, strOrNull(rows[0], "project_id")))) throw new Error("You cannot open that document.");
  const children = await sql<Row>`select id, title from documents where parent_id = ${id} order by title`;
  return {
    doc: mapDoc(rows[0], true),
    children: children.map((row) => ({ id: str(row, "id"), title: str(row, "title") })),
  };
}

export async function saveDoc(userId: string, input: { id?: string; title: string; body: string; category?: string; projectId?: string | null; parentId?: string | null; starred?: boolean }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const title = input.title.trim().slice(0, 180);
  if (!title) throw new Error("Title is required.");
  const category = (DOC_CATEGORIES as readonly string[]).includes(input.category ?? "") ? input.category! : "documentation";
  const projectId = input.projectId || null;
  if (projectId) await assertSeeProject(sql, member, projectId);
  const body = input.body.slice(0, 100000);
  if (input.id) {
    const current = await sql<Row>`select * from documents where id = ${input.id} limit 1`;
    if (!current[0]) throw new Error("Document not found.");
    if (!(await canSeeDoc(sql, member, strOrNull(current[0], "project_id")))) throw new Error("You cannot edit that document.");
    await sql`
      insert into document_revisions (id, document_id, body, title, user_id)
      values (${uid("rev")}, ${input.id}, ${str(current[0], "body")}, ${str(current[0], "title")}, ${member.userId})
    `;
    await sql`
      update documents set title = ${title}, body = ${body}, category = ${category},
        project_id = ${projectId}, parent_id = ${input.parentId ?? strOrNull(current[0], "parent_id")},
        starred = ${input.starred ?? bool(current[0], "starred")}, updated_at = now()
      where id = ${input.id}
    `;
    await logActivity(sql, member.userId, "doc.update", "document", input.id, title, projectId);
    return getDoc(userId, input.id);
  }
  const id = uid("doc");
  await sql`
    insert into documents (id, project_id, parent_id, title, category, body, owner_id, starred)
    values (${id}, ${projectId}, ${input.parentId ?? null}, ${title}, ${category}, ${body}, ${member.userId}, ${Boolean(input.starred)})
  `;
  await logActivity(sql, member.userId, "doc.create", "document", id, title, projectId);
  return getDoc(userId, id);
}

export async function deleteDoc(userId: string, id: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const rows = await sql<Row>`select * from documents where id = ${id} limit 1`;
  if (!rows[0]) return { ok: true };
  if (str(rows[0], "owner_id") !== member.userId && !isAdmin(member.role)) throw new Error("You cannot delete that document.");
  await sql`delete from documents where id = ${id}`;
  return { ok: true };
}

export async function listRevisions(userId: string, documentId: string) {
  const sql = await db();
  await getDoc(userId, documentId);
  const rows = await sql<Row>`
    select r.id, r.title, r.created_at, coalesce(m.name,'') as author
    from document_revisions r left join members m on m.user_id = r.user_id
    where r.document_id = ${documentId} order by r.created_at desc limit 30
  `;
  return rows.map((row) => ({ id: str(row, "id"), title: str(row, "title"), author: str(row, "author"), createdAt: instant(row.created_at) }));
}

export async function restoreRevision(userId: string, revisionId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const rows = await sql<Row>`select * from document_revisions where id = ${revisionId} limit 1`;
  if (!rows[0]) throw new Error("Revision not found.");
  return saveDoc(userId, {
    id: str(rows[0], "document_id"),
    title: str(rows[0], "title"),
    body: str(rows[0], "body"),
  });
}

async function stopRunning(sql: Awaited<ReturnType<typeof db>>, userId: string) {
  const rows = await sql<Row>`select * from time_entries where user_id = ${userId} and running = true`;
  for (const row of rows) {
    const started = new Date(instant(row.started_at)).getTime();
    const minutes = Math.max(1, Math.round((Date.now() - started) / 60000));
    await sql`update time_entries set running = false, ended_at = now(), minutes = ${minutes} where id = ${str(row, "id")}`;
  }
}

export async function listTime(userId: string, input: { from?: string; to?: string; userId?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const target = input.userId && isAdmin(member.role) ? input.userId : member.userId;
  const params: unknown[] = [target];
  let where = "te.user_id = $1";
  if (input.from) {
    params.push(input.from);
    where += ` and te.started_at >= $${params.length}::date`;
  }
  if (input.to) {
    params.push(input.to);
    where += ` and te.started_at < ($${params.length}::date + interval '1 day')`;
  }
  const rows = await sql.query<Row>(
    `select te.*, coalesce(p.name,'') as project_name, coalesce(t.title,'') as task_title, coalesce(m.name,'') as member_name
     from time_entries te
     left join projects p on p.id = te.project_id
     left join tasks t on t.id = te.task_id
     left join members m on m.user_id = te.user_id
     where ${where}
     order by te.started_at desc limit 200`,
    params,
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    userId: str(row, "user_id"),
    memberName: str(row, "member_name"),
    projectId: strOrNull(row, "project_id"),
    projectName: str(row, "project_name"),
    taskId: strOrNull(row, "task_id"),
    taskTitle: str(row, "task_title"),
    note: str(row, "note"),
    startedAt: instant(row.started_at),
    endedAt: row.ended_at ? instant(row.ended_at) : null,
    minutes: num(row, "minutes"),
    running: bool(row, "running"),
  }));
}

export async function startTimer(userId: string, input: { taskId?: string; projectId?: string; note?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  if (input.projectId) await assertSeeProject(sql, member, input.projectId);
  await stopRunning(sql, member.userId);
  const id = uid("tim");
  await sql`
    insert into time_entries (id, user_id, project_id, task_id, note, started_at, running)
    values (${id}, ${member.userId}, ${input.projectId ?? null}, ${input.taskId ?? null}, ${(input.note ?? "").slice(0, 240)}, now(), true)
  `;
  return { id };
}

export async function stopTimer(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  await stopRunning(sql, member.userId);
  return { ok: true };
}

export async function logTime(userId: string, input: { minutes: number; note?: string; projectId?: string; taskId?: string; date?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertWrite(member);
  const minutes = Math.max(1, Math.min(1440, Math.round(input.minutes)));
  const day = input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : new Date().toISOString().slice(0, 10);
  const id = uid("tim");
  await sql`
    insert into time_entries (id, user_id, project_id, task_id, note, started_at, ended_at, minutes, running)
    values (${id}, ${member.userId}, ${input.projectId ?? null}, ${input.taskId ?? null}, ${(input.note ?? "").slice(0, 240)}, ${day + "T09:00:00.000Z"}, ${day + "T09:00:00.000Z"}, ${minutes}, false)
  `;
  return { id };
}

export async function deleteTime(userId: string, id: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  await sql`delete from time_entries where id = ${id} and (user_id = ${member.userId} or ${isAdmin(member.role)})`;
  return { ok: true };
}
