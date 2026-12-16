import { createHmac, timingSafeEqual } from "node:crypto";
import {
  assertAdmin,
  db,
  instant,
  loadMember,
  logActivity,
  num,
  requireActive,
  str,
  type Row,
} from "./kit.server";
import { isAdmin, uid } from "@/lib/workspace/pure";
import { readDeployment } from "@/lib/deploy-policy";
import { restoreStoredBackup, storeBackup } from "./backup.server";
import { isEncrypted, openSecret, sealSecret } from "./secret-box.server";

const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

async function tokenOf(sql: Awaited<ReturnType<typeof db>>): Promise<string> {
  const rows = await sql<Row>`select github_token from workspace_settings where id = 1`;
  const stored = rows[0] ? str(rows[0], "github_token") : "";
  if (stored && !isEncrypted(stored)) {
    // Upgrade a legacy plaintext token the first time it is used.
    await sql`update workspace_settings set github_token = ${sealSecret(stored)} where id = 1`;
  }
  return openSecret(stored);
}

async function gh(token: string, path: string): Promise<unknown> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "PINCODE-IT-Workspace",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub responded ${response.status}${text ? `: ${text.slice(0, 140)}` : ""}`);
  }
  return response.json();
}

export async function githubState(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const token = await tokenOf(sql);
  const settings = await sql<Row>`select github_webhook_secret from workspace_settings where id = 1`;
  const secretOn = Boolean(settings[0] && str(settings[0], "github_webhook_secret"));
  if (!token) return { connected: false, login: "", webhook: secretOn, error: "" };
  try {
    const user = (await gh(token, "/user")) as { login?: string };
    return { connected: true, login: user.login ?? "", webhook: secretOn, error: "" };
  } catch (error) {
    return { connected: false, login: "", webhook: secretOn, error: error instanceof Error ? error.message : "GitHub is unavailable." };
  }
}

export async function saveGithub(userId: string, input: { token?: string; webhookSecret?: string; clearToken?: boolean; clearSecret?: boolean }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertAdmin(member);
  if (input.clearToken) await sql`update workspace_settings set github_token = null where id = 1`;
  else if (input.token && input.token.trim()) {
    await sql`update workspace_settings set github_token = ${sealSecret(input.token.trim())} where id = 1`;
  }
  if (input.clearSecret) await sql`update workspace_settings set github_webhook_secret = null where id = 1`;
  else if (input.webhookSecret && input.webhookSecret.trim()) {
    await sql`update workspace_settings set github_webhook_secret = ${sealSecret(input.webhookSecret.trim())} where id = 1`;
  }
  await logActivity(sql, member.userId, "github.settings", "integration", "github", "Updated GitHub connection settings");
  return githubState(userId);
}

function compactRepoItem(row: Record<string, unknown>, kind: string) {
  if (kind === "commit") {
    const commit = row.commit as { message?: string; author?: { name?: string; date?: string } } | undefined;
    return {
      id: String(row.sha ?? ""),
      title: commit?.message?.split("\n")[0] ?? "Commit",
      by: commit?.author?.name ?? "",
      at: commit?.author?.date ?? "",
      url: String(row.html_url ?? ""),
      state: "",
    };
  }
  const user = row.user as { login?: string } | undefined;
  return {
    id: String(row.number ?? row.id ?? ""),
    title: String(row.title ?? row.name ?? "Item"),
    by: user?.login ?? "",
    at: String(row.updated_at ?? row.created_at ?? row.published_at ?? ""),
    url: String(row.html_url ?? ""),
    state: String(row.state ?? row.tag_name ?? ""),
  };
}

export async function githubBrowse(userId: string, repo: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const state = await githubState(userId);
  const events = await sql<Row>`select id, event, repo, summary, created_at from github_events order by created_at desc limit 20`;
  const eventRows = events.map((row) => ({
    id: str(row, "id"),
    event: str(row, "event"),
    repo: str(row, "repo"),
    summary: str(row, "summary"),
    createdAt: instant(row.created_at),
  }));
  const projects = await sql<Row>`select id, name, github_repo from projects where github_repo <> '' order by name`;
  const repos = projects.map((row) => ({ id: str(row, "id"), name: str(row, "name"), repo: str(row, "github_repo") }));
  if (!repo) return { ...state, repos, events: eventRows, commits: [], pulls: [], issues: [], releases: [], branches: [] };
  if (!REPO.test(repo)) throw new Error("Repository must look like owner/name.");
  if (!state.connected) {
    return { ...state, repos, events: eventRows, commits: [], pulls: [], issues: [], releases: [], branches: [], error: state.error || "Connect GitHub before loading repository activity." };
  }
  const token = await tokenOf(sql);
  try {
    const [commits, pulls, issuesRaw, releases, branches] = await Promise.all([
      gh(token, `/repos/${repo}/commits?per_page=12`),
      gh(token, `/repos/${repo}/pulls?state=all&per_page=12`),
      gh(token, `/repos/${repo}/issues?state=all&per_page=12`),
      gh(token, `/repos/${repo}/releases?per_page=8`),
      gh(token, `/repos/${repo}/branches?per_page=20`),
    ]);
    const issues = (issuesRaw as Record<string, unknown>[]).filter((item) => !item.pull_request);
    return {
      ...state,
      repos,
      events: eventRows,
      error: "",
      commits: (commits as Record<string, unknown>[]).map((item) => compactRepoItem(item, "commit")),
      pulls: (pulls as Record<string, unknown>[]).map((item) => compactRepoItem(item, "pr")),
      issues: issues.map((item) => compactRepoItem(item, "issue")),
      releases: (releases as Record<string, unknown>[]).map((item) => compactRepoItem(item, "release")),
      branches: (branches as { name?: string }[]).map((item) => item.name ?? "").filter(Boolean),
    };
  } catch (error) {
    return {
      ...state,
      repos,
      events: eventRows,
      commits: [],
      pulls: [],
      issues: [],
      releases: [],
      branches: [],
      error: error instanceof Error ? error.message : "GitHub is unavailable. The rest of the workspace still works.",
    };
  }
}

export async function handleGithubWebhook(request: Request): Promise<Response> {
  const sql = await db();
  const settings = await sql<Row>`select github_webhook_secret from workspace_settings where id = 1`;
  const stored = settings[0] ? str(settings[0], "github_webhook_secret") : "";
  if (stored && !isEncrypted(stored)) {
    await sql`update workspace_settings set github_webhook_secret = ${sealSecret(stored)} where id = 1`;
  }
  const secret = openSecret(stored);
  if (!secret) return new Response("Webhook secret is not configured", { status: 503 });
  const body = await request.text();
  const header = request.headers.get("x-hub-signature-256") ?? "";
  const expected = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  const left = Buffer.from(header);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return new Response("Invalid signature", { status: 401 });
  }
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(body) as Record<string, unknown>;
  } catch {
    payload = {};
  }
  const event = request.headers.get("x-github-event") ?? "unknown";
  const repository = payload.repository as { full_name?: string } | undefined;
  const action = typeof payload.action === "string" ? payload.action : "";
  const titleSource = (payload.pull_request ?? payload.issue ?? payload.release) as { title?: string; name?: string } | undefined;
  const summary = [action, titleSource?.title ?? titleSource?.name ?? ""].filter(Boolean).join(" · ").slice(0, 240) || event;
  await sql`
    insert into github_events (id, event, repo, summary)
    values (${uid("ghe")}, ${event}, ${repository?.full_name ?? ""}, ${summary})
  `;
  return new Response("ok");
}

export async function getSettings(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select name, storage_quota_bytes, backup_retention,
      (github_token is not null and length(github_token) > 0) as github_on,
      (github_webhook_secret is not null and length(github_webhook_secret) > 0) as webhook_on
    from workspace_settings where id = 1
  `;
  const row = rows[0] ?? {};
  return {
    name: str(row, "name") || "PINCODE IT",
    quotaBytes: num(row, "storage_quota_bytes"),
    retention: num(row, "backup_retention") || 14,
    githubOn: row.github_on === true || row.github_on === "t",
    webhookOn: row.webhook_on === true || row.webhook_on === "t",
    role: member.role,
  };
}

export async function saveSettings(userId: string, input: { name?: string; quotaGb?: number; retention?: number }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertAdmin(member);
  const current = await getSettings(userId);
  const name = (input.name ?? current.name).trim().slice(0, 80) || current.name;
  const quota = input.quotaGb ? Math.max(1, Math.min(200, Math.round(input.quotaGb))) * 1024 * 1024 * 1024 : current.quotaBytes;
  const retention = input.retention ? Math.max(1, Math.min(90, Math.round(input.retention))) : current.retention;
  await sql`update workspace_settings set name = ${name}, storage_quota_bytes = ${quota}, backup_retention = ${retention} where id = 1`;
  await logActivity(sql, member.userId, "settings.update", "workspace", "1", `Workspace settings updated`);
  return getSettings(userId);
}

export async function storageReport(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertAdmin(member);
  const settings = await getSettings(userId);
  const totals = await sql<Row>`select count(*)::int as files, coalesce(sum(size_bytes),0)::int as bytes from files where trashed_at is null`;
  const trash = await sql<Row>`select count(*)::int as files, coalesce(sum(size_bytes),0)::int as bytes from files where trashed_at is not null`;
  const byProject = await sql<Row>`
    select coalesce(p.name, 'Unassigned') as name, count(*)::int as files, coalesce(sum(f.size_bytes),0)::int as bytes
    from files f left join projects p on p.id = f.project_id
    where f.trashed_at is null
    group by p.name order by bytes desc
  `;
  return {
    quotaBytes: settings.quotaBytes,
    usedBytes: num(totals[0] ?? {}, "bytes"),
    fileCount: num(totals[0] ?? {}, "files"),
    trashBytes: num(trash[0] ?? {}, "bytes"),
    trashCount: num(trash[0] ?? {}, "files"),
    byProject: byProject.map((row) => ({ name: str(row, "name"), files: num(row, "files"), bytes: num(row, "bytes") })),
  };
}

export async function healthReport(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertAdmin(member);
  const started = Date.now();
  await sql`select 1 as ok`;
  const dbMs = Date.now() - started;
  const storage = await storageReport(userId);
  const online = await sql<Row>`select count(*)::int as n from members where status = 'active' and last_active_at > now() - interval '70 seconds'`;
  const members = await sql<Row>`select count(*)::int as n from members where status = 'active'`;
  const low = storage.quotaBytes > 0 && storage.usedBytes / storage.quotaBytes > 0.85;
  const deployment = readDeployment();
  return {
    ok: true,
    dbMs,
    online: num(online[0] ?? {}, "n"),
    members: num(members[0] ?? {}, "n"),
    usedBytes: storage.usedBytes,
    quotaBytes: storage.quotaBytes,
    lowStorage: low,
    liveChannel: "server-events with polling fallback",
    database: deployment.mode === "preview" && !deployment.persistentDatabase ? "embedded-memory" : deployment.mode === "preview" ? "embedded-disk" : "postgres",
    storageDriver: deployment.driver,
    persistent: deployment.persistentDatabase && deployment.driver === "filesystem",
    checkedAt: new Date().toISOString(),
  };
}

export async function listAudit(userId: string) {
  const sql = await db();
  assertAdmin(requireActive(await loadMember(sql, userId)));
  const rows = await sql<Row>`
    select a.*, coalesce(m.name, a.user_id) as actor
    from audit_logs a left join members m on m.user_id = a.user_id
    order by a.created_at desc limit 100
  `;
  return rows.map((row) => ({
    id: str(row, "id"),
    actor: str(row, "actor"),
    actorId: str(row, "user_id"),
    action: str(row, "action"),
    detail: str(row, "detail"),
    createdAt: instant(row.created_at),
  }));
}

export async function reportBundle(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const tasks = await sql<Row>`
    select status, count(*)::int as n from tasks where parent_id is null group by status
  `;
  const priority = await sql<Row>`
    select priority, count(*)::int as n from tasks where parent_id is null and status <> 'completed' group by priority
  `;
  const timeProject = await sql<Row>`
    select coalesce(p.name, 'No project') as name, coalesce(sum(te.minutes),0)::int as minutes
    from time_entries te left join projects p on p.id = te.project_id
    where te.started_at > now() - interval '30 days'
    group by p.name order by minutes desc
  `;
  const timeMember = await sql<Row>`
    select m.name, coalesce(sum(te.minutes),0)::int as minutes
    from members m left join time_entries te on te.user_id = m.user_id and te.started_at > now() - interval '7 days'
    where m.status = 'active'
    group by m.name order by minutes desc
  `;
  const overdue = await sql<Row>`
    select t.title, p.name as project, t.due_date::text as due
    from tasks t join projects p on p.id = t.project_id
    where t.parent_id is null and t.status <> 'completed' and t.due_date is not null and t.due_date < current_date
    order by t.due_date limit 40
  `;
  const storage = await sql<Row>`select coalesce(sum(size_bytes),0)::int as bytes from files where trashed_at is null`;
  return {
    viewer: member.name,
    tasksByStatus: tasks.map((row) => ({ status: str(row, "status"), count: num(row, "n") })),
    openByPriority: priority.map((row) => ({ priority: str(row, "priority"), count: num(row, "n") })),
    timeByProject: timeProject.map((row) => ({ name: str(row, "name"), minutes: num(row, "minutes") })),
    timeByMember: timeMember.map((row) => ({ name: str(row, "name"), minutes: num(row, "minutes") })),
    overdue: overdue.map((row) => ({ title: str(row, "title"), project: str(row, "project"), due: str(row, "due") })),
    storageBytes: num(storage[0] ?? {}, "bytes"),
  };
}

type BackupPayload = {
  version: 1;
  projects: Row[];
  projectMembers: Row[];
  milestones: Row[];
  tasks: Row[];
  collaborators: Row[];
  comments: Row[];
  dependencies: Row[];
  channels: Row[];
  channelMembers: Row[];
  messages: Row[];
  documents: Row[];
  folders: Row[];
  files: Row[];
  timeEntries: Row[];
};

export async function createBackup(userId: string, note: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertAdmin(member);
  const saved = await storeBackup(sql, member.userId, note, "manual");
  await logActivity(sql, member.userId, "backup.create", "backup", saved.id, note || "Manual snapshot");
  return { id: saved.id, bytes: saved.bytes };
}

export async function listBackups(userId: string) {
  const sql = await db();
  assertAdmin(requireActive(await loadMember(sql, userId)));
  const rows = await sql<Row>`
    select b.id, b.note, b.size_bytes, b.created_at, b.location, b.checksum, b.kind, coalesce(m.name, '') as actor
    from backup_records b left join members m on m.user_id = b.created_by
    order by b.created_at desc
  `;
  return rows.map((row) => ({
    id: str(row, "id"),
    note: str(row, "note"),
    sizeBytes: num(row, "size_bytes"),
    actor: str(row, "actor"),
    actorId: str(row, "user_id"),
    createdAt: instant(row.created_at),
    location: str(row, "location") || "database",
    checksum: str(row, "checksum"),
    kind: str(row, "kind") || "logical",
  }));
}

export async function restoreBackup(userId: string, input: { id: string; confirm: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  assertAdmin(member);
  const settings = await sql<Row>`select name from workspace_settings where id = 1`;
  const name = settings[0] ? str(settings[0], "name") : "";
  if (input.confirm.trim() !== name) throw new Error("Type the workspace name to confirm restore.");
  const rows = await sql<Row>`select payload, location, archive_path from backup_records where id = ${input.id} limit 1`;
  if (!rows[0]) throw new Error("Backup not found.");
  const safety = await storeBackup(sql, member.userId, `Safety snapshot before restoring ${input.id}`, "safety");
  if (str(rows[0], "location") === "filesystem" && str(rows[0], "archive_path")) {
    try {
      await restoreStoredBackup(sql, str(rows[0], "archive_path"));
    } catch (error) {
      try {
        await restoreStoredBackup(sql, safety.directory);
      } catch (rollbackError) {
        throw new Error(
          `Restore failed and the safety snapshot could not be applied. ${error instanceof Error ? error.message : "Unknown error"}. Rollback: ${rollbackError instanceof Error ? rollbackError.message : "failed"}.`,
        );
      }
      throw new Error(`Restore failed. The pre-restore snapshot was put back. ${error instanceof Error ? error.message : ""}`);
    }
    await logActivity(sql, member.userId, "backup.restore", "backup", input.id, "Restored database rows and file storage from an external archive.");
    return { ok: true };
  }
  const payload = JSON.parse(str(rows[0], "payload")) as BackupPayload;
  if (payload.version !== 1) throw new Error("Unsupported backup version.");
  await sql`delete from message_reactions`;
  await sql`delete from messages`;
  await sql`delete from typing`;
  await sql`delete from channel_members`;
  await sql`delete from channels`;
  await sql`delete from task_files`;
  await sql`delete from task_activity`;
  await sql`delete from task_comments`;
  await sql`delete from task_dependencies`;
  await sql`delete from task_collaborators`;
  await sql`delete from tasks`;
  await sql`delete from milestones`;
  await sql`delete from project_members`;
  await sql`delete from document_revisions`;
  await sql`delete from documents`;
  await sql`delete from projects`;
  await sql`delete from file_grants`;
  await sql`delete from file_shares`;
  await sql`delete from file_versions`;
  await sql`delete from files`;
  await sql`delete from folders`;
  await sql`delete from time_entries`;
  for (const row of payload.projects) {
    await sql`
      insert into projects (id, code, name, description, icon, color, owner_id, status, priority, category, start_date, target_date, technologies, github_repo, is_sample)
      values (${str(row, "id")}, ${str(row, "code")}, ${str(row, "name")}, ${str(row, "description")}, ${str(row, "icon")}, ${str(row, "color")}, ${str(row, "owner_id")}, ${str(row, "status")}, ${str(row, "priority")}, ${str(row, "category")}, ${str(row, "start_date") || null}, ${str(row, "target_date") || null}, ${str(row, "technologies")}, ${str(row, "github_repo")}, ${row.is_sample === true})
    `;
  }
  for (const row of payload.projectMembers) {
    const exists = await sql<Row>`select user_id from members where user_id = ${str(row, "user_id")} limit 1`;
    if (!exists[0]) continue;
    await sql`insert into project_members (project_id, user_id, member_role) values (${str(row, "project_id")}, ${str(row, "user_id")}, ${str(row, "member_role") || "member"}) on conflict do nothing`;
  }
  for (const row of payload.milestones) {
    await sql`insert into milestones (id, project_id, title, description, due_date, status) values (${str(row, "id")}, ${str(row, "project_id")}, ${str(row, "title")}, ${str(row, "description")}, ${str(row, "due_date") || null}, ${str(row, "status") || "open"})`;
  }
  const taskRows = [...payload.tasks].sort((a, b) => Number(Boolean(str(a, "parent_id"))) - Number(Boolean(str(b, "parent_id"))));
  for (const row of taskRows) {
    await sql`
      insert into tasks (id, project_id, parent_id, title, description, kind, status, priority, assignee_id, creator_id, start_date, due_date, estimate_minutes, actual_minutes, tags, recur, github_ref, position)
      values (${str(row, "id")}, ${str(row, "project_id")}, ${str(row, "parent_id") || null}, ${str(row, "title")}, ${str(row, "description")}, ${str(row, "kind") || "task"}, ${str(row, "status")}, ${str(row, "priority")}, ${str(row, "assignee_id") || null}, ${str(row, "creator_id")}, ${str(row, "start_date") || null}, ${str(row, "due_date") || null}, ${num(row, "estimate_minutes")}, ${num(row, "actual_minutes")}, ${str(row, "tags")}, ${str(row, "recur")}, ${str(row, "github_ref")}, ${num(row, "position")})
    `;
  }
  for (const row of payload.collaborators) await sql`insert into task_collaborators (task_id, user_id) values (${str(row, "task_id")}, ${str(row, "user_id")}) on conflict do nothing`;
  for (const row of payload.comments) await sql`insert into task_comments (id, task_id, user_id, body) values (${str(row, "id")}, ${str(row, "task_id")}, ${str(row, "user_id")}, ${str(row, "body")})`;
  for (const row of payload.dependencies) await sql`insert into task_dependencies (task_id, depends_on_id) values (${str(row, "task_id")}, ${str(row, "depends_on_id")}) on conflict do nothing`;
  for (const row of payload.channels) {
    await sql`
      insert into channels (id, name, kind, project_id, description, is_private, is_sample, created_by)
      values (${str(row, "id")}, ${str(row, "name")}, ${str(row, "kind")}, ${str(row, "project_id") || null}, ${str(row, "description")}, ${row.is_private === true}, ${row.is_sample === true}, ${str(row, "created_by")})
    `;
  }
  for (const row of payload.channelMembers) {
    await sql`insert into channel_members (channel_id, user_id) values (${str(row, "channel_id")}, ${str(row, "user_id")}) on conflict do nothing`;
  }
  for (const row of payload.messages) {
    await sql`insert into messages (id, channel_id, user_id, body, reply_to_id, pinned) values (${str(row, "id")}, ${str(row, "channel_id")}, ${str(row, "user_id")}, ${str(row, "body")}, ${str(row, "reply_to_id") || null}, ${row.pinned === true})`;
  }
  const docs = [...payload.documents].sort((a, b) => Number(Boolean(str(a, "parent_id"))) - Number(Boolean(str(b, "parent_id"))));
  for (const row of docs) {
    await sql`
      insert into documents (id, project_id, parent_id, title, category, body, owner_id, starred)
      values (${str(row, "id")}, ${str(row, "project_id") || null}, ${str(row, "parent_id") || null}, ${str(row, "title")}, ${str(row, "category")}, ${str(row, "body")}, ${str(row, "owner_id")}, ${row.starred === true})
    `;
  }
  const folders = [...payload.folders].sort((a, b) => Number(Boolean(str(a, "parent_id"))) - Number(Boolean(str(b, "parent_id"))));
  for (const row of folders) {
    await sql`insert into folders (id, parent_id, name, project_id, owner_id) values (${str(row, "id")}, ${str(row, "parent_id") || null}, ${str(row, "name")}, ${str(row, "project_id") || null}, ${str(row, "owner_id")})`;
  }
  for (const row of payload.files) {
    await sql`
      insert into files (id, folder_id, project_id, name, mime, size_bytes, content, owner_id, starred, version)
      values (${str(row, "id")}, ${str(row, "folder_id") || null}, ${str(row, "project_id") || null}, ${str(row, "name")}, ${str(row, "mime")}, ${0}, ${""}, ${str(row, "owner_id")}, ${row.starred === true}, ${num(row, "version") || 1})
    `;
  }
  for (const row of payload.timeEntries) {
    await sql`
      insert into time_entries (id, user_id, project_id, task_id, note, started_at, ended_at, minutes, running)
      values (${str(row, "id")}, ${str(row, "user_id")}, ${str(row, "project_id") || null}, ${str(row, "task_id") || null}, ${str(row, "note")}, ${str(row, "started_at")}, ${str(row, "started_at")}, ${num(row, "minutes")}, false)
    `;
  }
  await logActivity(sql, member.userId, "backup.restore", "backup", input.id, "Restored a workspace snapshot. File bytes are not included.");
  return { ok: true };
}

export async function workload(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = isAdmin(member.role)
    ? await sql<Row>`
        select m.user_id, m.name, m.role, m.department,
          (select count(*)::int from tasks t where t.assignee_id = m.user_id and t.parent_id is null and t.status <> 'completed') as open_tasks,
          (select coalesce(sum(minutes),0)::int from time_entries te where te.user_id = m.user_id and te.started_at > now() - interval '7 days') as minutes_week
        from members m where m.status = 'active' order by open_tasks desc, m.name
      `
    : await sql<Row>`
        select m.user_id, m.name, m.role, m.department,
          (select count(*)::int from tasks t where t.assignee_id = m.user_id and t.parent_id is null and t.status <> 'completed'
            and t.project_id in (select project_id from project_members where user_id = ${member.userId})) as open_tasks,
          (select coalesce(sum(minutes),0)::int from time_entries te where te.user_id = m.user_id and te.started_at > now() - interval '7 days') as minutes_week
        from members m
        where m.status = 'active' and (
          m.user_id = ${member.userId} or m.user_id in (
            select pm2.user_id from project_members pm2
            where pm2.project_id in (select project_id from project_members where user_id = ${member.userId})
          )
        )
        order by open_tasks desc, m.name
      `;
  return rows.map((row) => ({
    userId: str(row, "user_id"),
    name: str(row, "name"),
    role: str(row, "role"),
    department: str(row, "department"),
    openTasks: num(row, "open_tasks"),
    minutesWeek: num(row, "minutes_week"),
  }));
}
