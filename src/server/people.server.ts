import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import {
  assertAdmin,
  bool,
  cleanColor,
  cleanPriority,
  cleanStatus,
  dateOrNull,
  db,
  identity,
  inList,
  instant,
  joinPublicChannels,
  loadMember,
  logActivity,
  mapMember,
  notify,
  num,
  queryProjects,
  queryTasks,
  requireActive,
  str,
  visibleProjectIds,
  type Row,
} from "./kit.server";
import {
  DOC_CATEGORIES,
  isAdmin,
  isRole,
  likePattern,
  uid,
} from "@/lib/workspace/pure";
import type { Boot, Member } from "@/lib/workspace/types";
import { assertSetupAllowed, setupMode } from "./setup-guard.server";

async function workspaceName(sql: Awaited<ReturnType<typeof db>>): Promise<string> {
  const rows = await sql<Row>`select name from workspace_settings where id = 1`;
  return rows[0] ? str(rows[0], "name") : "PINCODE IT";
}

export async function bootWorkspace(userId: string): Promise<Boot> {
  const sql = await db();
  const who = await identity(sql, userId);
  let member = await loadMember(sql, userId);
  const name = await workspaceName(sql);
  if (!member) {
    const countRows = await sql<Row>`select count(*)::int as n from members`;
    const total = num(countRows[0] ?? {}, "n");
    if (total === 0) {
      return {
        needsSetup: true,
        setupMode: setupMode(),
        suggestedName: who.name,
        suggestedEmail: who.email,
        workspaceName: name,
        member: null,
        unread: 0,
        chatUnread: 0,
        online: [],
        running: null,
      };
    }
    const invites = await sql<Row>`
      select * from invites
      where lower(email) = lower(${who.email}) and accepted_at is null
      order by created_at desc
      limit 1
    `;
    const invite = invites[0];
    const role = invite && isRole(str(invite, "role")) ? str(invite, "role") : "viewer";
    const status = invite ? "active" : "pending";
    const colors = ["cyan", "amber", "slate", "ok", "danger"];
    await sql`
      insert into members (user_id, name, email, job_title, department, role, status, avatar_color, last_active_at)
      values (
        ${userId},
        ${invite ? str(invite, "name") || who.name : who.name},
        ${who.email},
        ${""},
        ${"General"},
        ${role},
        ${status},
        ${colors[total % colors.length]},
        now()
      )
    `;
    if (invite) {
      await sql`update invites set accepted_at = now() where id = ${str(invite, "id")}`;
      await joinPublicChannels(sql, userId);
      await (await import("./welcome.server")).onMemberActivated(userId);
    }
    member = await loadMember(sql, userId);
    const admins = await sql<Row>`select user_id from members where role in ('super_admin', 'admin') and status = 'active'`;
    for (const admin of admins) {
      if (str(admin, "user_id") === userId) continue;
      await notify(
        sql,
        str(admin, "user_id"),
        "access",
        status === "active" ? "Invite accepted" : "Access request",
        `${member?.name ?? who.name} ${status === "active" ? "joined" : "is waiting for approval"}`,
        "/admin/users",
      );
    }
  } else if (member.status === "active") {
    await sql`update members set last_active_at = now() where user_id = ${userId}`;
    await joinPublicChannels(sql, userId);
  }
  const unreadRows = await sql<Row>`select count(*)::int as n from notifications where user_id = ${userId} and read_at is null`;
  const chatRows = await sql<Row>`
    select count(*)::int as n from messages m
    join channel_members cm on cm.channel_id = m.channel_id and cm.user_id = ${userId}
    where m.deleted_at is null and m.user_id <> ${userId}
      and m.created_at > coalesce(cm.last_read_at, '1970-01-01'::timestamptz)
  `;
  const onlineRows = await sql<Row>`
    select user_id, name from members
    where status = 'active' and last_active_at > now() - interval '70 seconds'
    order by name
  `;
  const runningRows = await sql<Row>`
    select te.id, te.started_at, te.task_id, te.project_id,
      coalesce(t.title, '') as task_title,
      coalesce(p.name, '') as project_name
    from time_entries te
    left join tasks t on t.id = te.task_id
    left join projects p on p.id = te.project_id
    where te.user_id = ${userId} and te.running = true
    order by te.started_at desc
    limit 1
  `;
  const running = runningRows[0];
  return {
    needsSetup: false,
    suggestedName: who.name,
    suggestedEmail: who.email,
    workspaceName: name,
    member,
    unread: num(unreadRows[0] ?? {}, "n"),
    chatUnread: num(chatRows[0] ?? {}, "n"),
    online: onlineRows.map((row) => ({ userId: str(row, "user_id"), name: str(row, "name") })),
    running: running
      ? {
          id: str(running, "id"),
          startedAt: instant(running.started_at),
          taskId: str(running, "task_id") || null,
          projectId: str(running, "project_id") || null,
          taskTitle: str(running, "task_title"),
          projectName: str(running, "project_name"),
        }
      : null,
  };
}

export async function completeSetup(userId: string, input: { name: string; jobTitle: string; department: string; workspaceName: string; setupToken?: string }) {
  assertSetupAllowed(input.setupToken);
  const sql = await db();
  const countRows = await sql<Row>`select count(*)::int as n from members`;
  if (num(countRows[0] ?? {}, "n") > 0) throw new Error("This workspace is already set up.");
  const who = await identity(sql, userId);
  const display = input.name.trim().slice(0, 80) || who.name;
  const company = input.workspaceName.trim().slice(0, 80) || "PINCODE IT";
  await sql`
    insert into members (user_id, name, email, job_title, department, role, status, avatar_color, last_active_at)
    values (${userId}, ${display}, ${who.email}, ${input.jobTitle.trim().slice(0, 80)}, ${input.department.trim().slice(0, 80) || "General"}, ${"super_admin"}, ${"active"}, ${"cyan"}, now())
  `;
  await sql`update workspace_settings set name = ${company} where id = 1`;
  const defaults: [string, string][] = [
    ["general", "Company-wide conversation"],
    ["announcements", "Lead announcements"],
    ["development", "Engineering discussion"],
    ["bug-reports", "Defects that need a home"],
    ["design", "Interface and brand"],
  ];
  for (const [channelName, description] of defaults) {
    const id = uid("chn");
    await sql`
      insert into channels (id, name, kind, description, is_private, created_by)
      values (${id}, ${channelName}, ${"channel"}, ${description}, false, ${userId})
    `;
    await sql`insert into channel_members (channel_id, user_id, last_read_at) values (${id}, ${userId}, now())`;
  }
  await logActivity(sql, userId, "workspace.setup", "workspace", "1", `Created workspace ${company}`);
  await (await import("./welcome.server")).onMemberActivated(userId);
  return bootWorkspace(userId);
}

export async function updateMe(userId: string, input: { name?: string; jobTitle?: string; department?: string; notifyTasks?: boolean; notifyMentions?: boolean; notifyFiles?: boolean }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const name = (input.name ?? member.name).trim().slice(0, 80) || member.name;
  const job = (input.jobTitle ?? member.jobTitle).trim().slice(0, 80);
  const dept = (input.department ?? member.department).trim().slice(0, 80) || "General";
  const notifyTasks = input.notifyTasks ?? member.notifyTasks;
  const notifyMentions = input.notifyMentions ?? member.notifyMentions;
  const notifyFiles = input.notifyFiles ?? member.notifyFiles;
  await sql`
    update members set name = ${name}, job_title = ${job}, department = ${dept},
      notify_tasks = ${notifyTasks}, notify_mentions = ${notifyMentions}, notify_files = ${notifyFiles},
      updated_at = now()
    where user_id = ${userId}
  `;
  return loadMember(sql, userId);
}

export async function listMembers(userId: string): Promise<Member[]> {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select * from members order by status, name`;
  return rows.map(mapMember);
}

export async function updateMember(userId: string, input: { userId: string; role?: string; status?: string; jobTitle?: string; department?: string; name?: string }) {
  const sql = await db();
  const actor = requireActive(await loadMember(sql, userId));
  assertAdmin(actor);
  const target = await loadMember(sql, input.userId);
  if (!target) throw new Error("Member not found.");
  const role = input.role ? (isRole(input.role) ? input.role : (() => { throw new Error("Invalid role."); })()) : target.role;
  const status = input.status ?? target.status;
  if (!["active", "pending", "suspended"].includes(status)) throw new Error("Invalid status.");
  if (target.userId === actor.userId && role !== "super_admin") {
    const others = await sql<Row>`select count(*)::int as n from members where role = 'super_admin' and status = 'active' and user_id <> ${actor.userId}`;
    if (num(others[0] ?? {}, "n") === 0) throw new Error("The workspace needs at least one active super admin.");
  }
  if (target.userId === actor.userId && status !== "active") throw new Error("You cannot suspend your own account.");
  await sql`
    update members set role = ${role}, status = ${status},
      job_title = ${(input.jobTitle ?? target.jobTitle).slice(0, 80)},
      department = ${(input.department ?? target.department).slice(0, 80) || "General"},
      name = ${(input.name ?? target.name).trim().slice(0, 80) || target.name},
      updated_at = now()
    where user_id = ${target.userId}
  `;
  if (status === "active") await joinPublicChannels(sql, target.userId);
  if (status === "active" && target.status !== "active") await (await import("./welcome.server")).onMemberActivated(target.userId);
  await logActivity(sql, actor.userId, "member.update", "member", target.userId, `${target.name} is now ${role} (${status})`);
  if (status !== target.status || role !== target.role) {
    await notify(sql, target.userId, "access", "Account updated", `Your role is ${role} and your status is ${status}.`, "/my");
  }
  return loadMember(sql, target.userId);
}

export async function inviteMember(userId: string, input: { email: string; role: string; name?: string }) {
  const sql = await db();
  const actor = requireActive(await loadMember(sql, userId));
  assertAdmin(actor);
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email.");
  if (!isRole(input.role) || input.role === "super_admin") throw new Error("Choose a role other than super admin.");
  const existing = await sql<Row>`select user_id from members where lower(email) = ${email} limit 1`;
  if (existing[0]) throw new Error("That person already has an account.");
  await sql`delete from invites where lower(email) = ${email} and accepted_at is null`;
  const id = uid("inv");
  await sql`
    insert into invites (id, email, role, name, invited_by)
    values (${id}, ${email}, ${input.role}, ${(input.name ?? "").trim().slice(0, 80)}, ${actor.userId})
  `;
  await logActivity(sql, actor.userId, "member.invite", "invite", id, `Invited ${email} as ${input.role}`);
  return { id, email, role: input.role };
}

export async function listInvites(userId: string) {
  const sql = await db();
  assertAdmin(requireActive(await loadMember(sql, userId)));
  const rows = await sql<Row>`select * from invites where accepted_at is null order by created_at desc`;
  return rows.map((row) => ({
    id: str(row, "id"),
    email: str(row, "email"),
    role: str(row, "role"),
    name: str(row, "name"),
    createdAt: instant(row.created_at),
  }));
}

export async function revokeInvite(userId: string, id: string) {
  const sql = await db();
  assertAdmin(requireActive(await loadMember(sql, userId)));
  await sql`delete from invites where id = ${id} and accepted_at is null`;
  return { ok: true };
}

export async function listDepartments(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select department, count(*)::int as members
    from members where status <> 'suspended'
    group by department order by department
  `;
  return rows.map((row) => ({ department: str(row, "department") || "General", members: num(row, "members") }));
}

export async function renameDepartment(userId: string, input: { from: string; to: string }) {
  const sql = await db();
  const actor = requireActive(await loadMember(sql, userId));
  assertAdmin(actor);
  const from = input.from.trim().slice(0, 80);
  const to = input.to.trim().slice(0, 80);
  if (!from || !to) throw new Error("Department names are required.");
  await sql`update members set department = ${to}, updated_at = now() where department = ${from}`;
  await logActivity(sql, actor.userId, "department.rename", "department", to, `${from} → ${to}`);
  return listDepartments(userId);
}

async function scopeClause(sql: Awaited<ReturnType<typeof db>>, member: Member, column: string) {
  const scope = await visibleProjectIds(sql, member);
  if (scope === "all") return { clause: "true", params: [] as string[] };
  return inList(scope, column, 1);
}

export async function dashboard(userId: string, input: { projectId?: string; memberId?: string; status?: string; from?: string; to?: string }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const from = input.from ? dateOrNull(input.from) : null;
  const to = input.to ? dateOrNull(input.to) : null;
  if (input.projectId) {
    const allowed = await queryProjects(sql, "p.id = $1", [input.projectId]);
    if (!allowed[0]) throw new Error("Project not found.");
    const { canSeeProject } = await import("./kit.server");
    if (!(await canSeeProject(sql, member, input.projectId))) throw new Error("You do not have access to that project.");
  }
  const scope = await scopeClause(sql, member, "p.id");
  let where = scope.clause;
  const params = [...scope.params];
  if (input.projectId) {
    params.push(input.projectId);
    where += ` and p.id = $${params.length}`;
  }
  const projects = await queryProjects(sql, where, params);
  const taskScope = await scopeClause(sql, member, "t.project_id");
  let taskWhere = `${taskScope.clause} and t.parent_id is null`;
  const taskParams = [...taskScope.params];
  if (input.projectId) {
    taskParams.push(input.projectId);
    taskWhere += ` and t.project_id = $${taskParams.length}`;
  }
  if (input.memberId) {
    taskParams.push(input.memberId);
    taskWhere += ` and t.assignee_id = $${taskParams.length}`;
  }
  if (input.status) {
    taskParams.push(cleanStatus(input.status, "task"));
    taskWhere += ` and t.status = $${taskParams.length}`;
  }
  if (from) {
    taskParams.push(from);
    taskWhere += ` and t.due_date >= $${taskParams.length}::date`;
  }
  if (to) {
    taskParams.push(to);
    taskWhere += ` and t.due_date <= $${taskParams.length}::date`;
  }
  const tasks = await queryTasks(sql, taskWhere, taskParams, "t.due_date asc nulls last, t.updated_at desc");
  const mine = tasks.filter((task) => task.assigneeId === member.userId && task.status !== "completed").slice(0, 8);
  const overdue = tasks.filter((task) => task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10) && task.status !== "completed");
  const upcoming = tasks
    .filter((task) => task.dueDate && task.status !== "completed" && task.dueDate >= new Date().toISOString().slice(0, 10))
    .slice(0, 8);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const completedWeek = tasks.filter((task) => task.status === "completed" && task.updatedAt >= weekAgo).length;
  // Seven-day trend (oldest first) for the stat-card sparklines: tasks created and tasks completed per day.
  const trendDays = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10));
  const trend = {
    days: trendDays,
    created: trendDays.map((day) => tasks.filter((task) => task.createdAt.slice(0, 10) === day).length),
    completed: trendDays.map((day) => tasks.filter((task) => task.status === "completed" && task.updatedAt.slice(0, 10) === day).length),
    projects: trendDays.map((day) => projects.filter((project) => project.updatedAt.slice(0, 10) === day).length),
  };
  const byStatusMap = new Map<string, number>();
  for (const task of tasks) byStatusMap.set(task.status, (byStatusMap.get(task.status) ?? 0) + 1);
  const byProjectStatus = new Map<string, number>();
  for (const project of projects) byProjectStatus.set(project.status, (byProjectStatus.get(project.status) ?? 0) + 1);
  const workloadMap = new Map<string, { name: string; open: number }>();
  for (const task of tasks) {
    if (!task.assigneeId || task.status === "completed") continue;
    const current = workloadMap.get(task.assigneeId) ?? { name: task.assigneeName || "Unassigned", open: 0 };
    current.open += 1;
    workloadMap.set(task.assigneeId, current);
  }
  const fileScope = await scopeClause(sql, member, "coalesce(f.project_id, '')");
  // Recent files the actor can see: owned, granted, or on a visible project.
  const fileParams: string[] = [member.userId];
  let fileWhere = `(f.owner_id = $1 or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1)`;
  if (isAdmin(member.role)) {
    // Admins see every file; the clause takes no parameters, so none may be bound.
    fileWhere = `(true`;
    fileParams.length = 0;
  } else if ((await visibleProjectIds(sql, member)) !== "all") {
    const ids = (await visibleProjectIds(sql, member)) as string[];
    if (ids.length) {
      const filter = inList(ids, "f.project_id", 2);
      fileParams.push(...filter.params);
      fileWhere += ` or ${filter.clause}`;
    }
  }
  fileWhere += ") and f.trashed_at is null";
  void fileScope;
  const recentFiles = await sql.query<Row>(
    `select f.id, f.name, f.size_bytes, f.updated_at, f.owner_id, coalesce(m.name, '') as owner_name, f.folder_id, f.project_id, f.mime, f.starred, f.version, f.trashed_at
     from files f left join members m on m.user_id = f.owner_id
     where ${fileWhere}
     order by f.updated_at desc limit 6`,
    fileParams,
  );
  const recentMessages = await sql.query<Row>(
    `select msg.id, msg.body, msg.created_at, msg.channel_id, c.name as channel_name, m.name as author
     from messages msg
     join channels c on c.id = msg.channel_id
     join channel_members cm on cm.channel_id = c.id and cm.user_id = $1
     left join members m on m.user_id = msg.user_id
     where msg.deleted_at is null
     order by msg.created_at desc limit 6`,
    [member.userId],
  );
  const activity = await activityFeed(userId);
  await scanDeadlines(sql, tasks);
  const activeMembers = isAdmin(member.role)
    ? num((await sql<Row>`select count(*)::int as n from members where status = 'active'`)[0] ?? {}, "n")
    : new Set(tasks.map((task) => task.assigneeId).filter(Boolean)).size;
  return {
    stats: {
      totalProjects: projects.filter((project) => project.status !== "archived").length,
      activeProjects: projects.filter((project) => project.status === "active").length,
      completedProjects: projects.filter((project) => project.status === "completed").length,
      totalTasks: tasks.length,
      inProgress: tasks.filter((task) => task.status === "in_progress").length,
      overdue: overdue.length,
      completedWeek,
      members: activeMembers,
    },
    trend,
    tasksByStatus: [...byStatusMap.entries()].map(([status, count]) => ({ status, count })),
    projectsByStatus: [...byProjectStatus.entries()].map(([status, count]) => ({ status, count })),
    projects: projects.slice(0, 8),
    mine,
    upcoming,
    overdue: overdue.slice(0, 8),
    workload: [...workloadMap.entries()].map(([id, value]) => ({ userId: id, name: value.name, open: value.open })),
    recentFiles: recentFiles.map((row) => ({
      id: str(row, "id"),
      name: str(row, "name"),
      sizeBytes: num(row, "size_bytes"),
      ownerName: str(row, "owner_name"),
      updatedAt: instant(row.updated_at),
    })),
    recentMessages: recentMessages.map((row) => ({
      id: str(row, "id"),
      body: str(row, "body").slice(0, 180),
      channel: str(row, "channel_name"),
      channelId: str(row, "channel_id"),
      author: str(row, "author"),
      createdAt: instant(row.created_at),
    })),
    activity: activity.slice(0, 12),
    github: await recentGithub(sql),
  };
}

async function scanDeadlines(sql: Awaited<ReturnType<typeof db>>, tasks: { id: string; title: string; assigneeId: string | null; dueDate: string | null; status: string }[]) {
  const today = new Date().toISOString().slice(0, 10);
  for (const task of tasks) {
    if (!task.assigneeId || !task.dueDate || task.status === "completed") continue;
    if (task.dueDate > today && task.dueDate !== today) {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      if (task.dueDate > tomorrow) continue;
    }
    const kind = task.dueDate < today ? "overdue" : "due";
    const existing = await sql<Row>`
      select id from notifications
      where user_id = ${task.assigneeId} and kind = ${kind} and href = ${"/tasks?task=" + task.id}
        and created_at > now() - interval '20 hours'
      limit 1
    `;
    if (existing[0]) continue;
    const prefs = await sql<Row>`select notify_tasks from members where user_id = ${task.assigneeId}`;
    if (prefs[0] && !bool(prefs[0], "notify_tasks")) continue;
    await notify(
      sql,
      task.assigneeId,
      kind,
      kind === "overdue" ? "Task overdue" : "Deadline approaching",
      task.title,
      `/tasks?task=${task.id}`,
    );
  }
}

async function recentGithub(sql: Awaited<ReturnType<typeof db>>) {
  const rows = await sql<Row>`select id, event, repo, summary, created_at from github_events order by created_at desc limit 6`;
  return rows.map((row) => ({
    id: str(row, "id"),
    event: str(row, "event"),
    repo: str(row, "repo"),
    summary: str(row, "summary"),
    createdAt: instant(row.created_at),
  }));
}

export async function activityFeed(userId: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const scope = await visibleProjectIds(sql, member);
  const params: string[] = [];
  let where = "true";
  if (scope !== "all") {
    const filter = inList(scope, "a.project_id", 1);
    params.push(...filter.params);
    where = `(a.project_id is null or ${filter.clause} or a.user_id = $${filter.next})`;
    params.push(member.userId);
  }
  const rows = await sql.query<Row>(
    `select a.*, coalesce(m.name, 'Someone') as actor
     from activity a left join members m on m.user_id = a.user_id
     where ${where}
     order by a.created_at desc limit 40`,
    params,
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    action: str(row, "action"),
    entity: str(row, "entity"),
    entityId: str(row, "entity_id"),
    detail: str(row, "detail"),
    projectId: str(row, "project_id") || null,
    actor: str(row, "actor"),
    actorId: str(row, "user_id"),
    createdAt: instant(row.created_at),
  }));
}

export async function searchAll(userId: string, q: string) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const query = q.trim();
  if (query.length < 2) return { projects: [], tasks: [], documents: [], files: [], messages: [] };
  const like = likePattern(query);
  const scope = await scopeClause(sql, member, "p.id");
  const projects = await queryProjects(sql, `${scope.clause} and (p.name ilike $${scope.params.length + 1} or p.code ilike $${scope.params.length + 1})`, [...scope.params, like]);
  const taskScope = await scopeClause(sql, member, "t.project_id");
  const tasks = await queryTasks(
    sql,
    `${taskScope.clause} and t.parent_id is null and (t.title ilike $${taskScope.params.length + 1} or t.description ilike $${taskScope.params.length + 1})`,
    [...taskScope.params, like],
  );
  const docs = await sql.query<Row>(
    `select d.id, d.title, d.category, d.project_id from documents d
     where (d.title ilike $1 or d.body ilike $1)
       and ($2::boolean or d.project_id is null or d.project_id = any($3::text[]))
     order by d.updated_at desc limit 8`,
    [like, isAdmin(member.role), isAdmin(member.role) ? [] : ((await visibleProjectIds(sql, member)) as string[])],
  );
  const files = await sql.query<Row>(
    `select f.id, f.name from files f
     where f.trashed_at is null and f.name ilike $1
       and (f.owner_id = $2 or $3::boolean or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $2) or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $2))
     order by f.updated_at desc limit 8`,
    [like, member.userId, isAdmin(member.role)],
  );
  const messages = await sql.query<Row>(
    `select msg.id, msg.body, msg.channel_id, c.name as channel_name
     from messages msg
     join channels c on c.id = msg.channel_id
     join channel_members cm on cm.channel_id = c.id and cm.user_id = $2
     where msg.deleted_at is null and msg.body ilike $1
     order by msg.created_at desc limit 8`,
    [like, member.userId],
  );
  return {
    projects: projects.slice(0, 8).map((project) => ({ id: project.id, label: project.name, hint: project.code })),
    tasks: tasks.slice(0, 8).map((task) => ({ id: task.id, label: task.title, hint: task.projectCode })),
    documents: docs.map((row) => ({ id: str(row, "id"), label: str(row, "title"), hint: str(row, "category") })),
    files: files.map((row) => ({ id: str(row, "id"), label: str(row, "name"), hint: "File" })),
    messages: messages.map((row) => ({
      id: str(row, "channel_id"),
      label: str(row, "body").slice(0, 80),
      hint: `#${str(row, "channel_name")}`,
    })),
  };
}

export async function listNotifications(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select * from notifications where user_id = ${userId} order by created_at desc limit 80`;
  return rows.map((row) => ({
    id: str(row, "id"),
    kind: str(row, "kind"),
    title: str(row, "title"),
    body: str(row, "body"),
    href: str(row, "href"),
    readAt: row.read_at == null ? null : instant(row.read_at),
    createdAt: instant(row.created_at),
  }));
}

export async function markNotification(userId: string, id: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  await sql`update notifications set read_at = now() where id = ${id} and user_id = ${userId} and read_at is null`;
  return { ok: true };
}

export async function markAllNotifications(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  await sql`update notifications set read_at = now() where user_id = ${userId} and read_at is null`;
  return { ok: true };
}

export async function issuePasswordReset(actorId: string, targetUserId: string) {
  const sql = await db();
  const actor = requireActive(await loadMember(sql, actorId));
  assertAdmin(actor);
  const target = await sql<Row>`select user_id from members where user_id = ${targetUserId} limit 1`;
  if (!target[0]) throw new Error("Member not found.");
  const token = randomBytes(24).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const id = uid("pwr");
  await sql`
    insert into password_resets (id, user_id, token_hash, created_by, expires_at)
    values (${id}, ${targetUserId}, ${tokenHash}, ${actor.userId}, now() + interval '2 hours')
  `;
  await logActivity(sql, actor.userId, "auth.reset-issue", "member", targetUserId, "Issued a password reset");
  return { token, expiresInHours: 2 };
}

export async function completePasswordReset(input: { token: string; password: string }) {
  const password = input.password ?? "";
  const token = (input.token ?? "").trim();
  if (token.length < 16) throw new Error("Reset link is invalid or expired.");
  if (password.length < 12 || password.length > 128) throw new Error("Use a password of 12 to 128 characters.");
  const sql = await db();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const rows = await sql<Row>`
    select * from password_resets
    where token_hash = ${tokenHash} and used_at is null and expires_at > now()
    limit 1
  `;
  if (!rows[0]) throw new Error("Reset link is invalid or expired.");
  const userId = str(rows[0], "user_id");
  const hash = await hashPassword(password);
  const accounts = await sql<Row>`select id from "account" where "userId" = ${userId} and "providerId" = 'credential' limit 1`;
  if (!accounts[0]) throw new Error("This account does not use a password. Sign in with the original provider.");
  await sql`update "account" set "password" = ${hash}, "updatedAt" = now() where "id" = ${str(accounts[0], "id")}`;
  await sql`update password_resets set used_at = now() where id = ${str(rows[0], "id")}`;
  await sql`delete from "session" where "userId" = ${userId}`;
  return { ok: true };
}

export { DOC_CATEGORIES, cleanColor, cleanPriority, cleanStatus };


// ---------------------------------------------------------------------------
// Merge two accounts that belong to the same person.
// ---------------------------------------------------------------------------

/** Columns that hold a member's user id as plain text (no foreign key). */
const REF_COLUMNS = ["user_id", "created_by", "owner_id", "to_user", "from_user", "invited_by", "granted_by", "creator_id", "assignee_id"];
/** Auth tables are handled explicitly; the rest hold nothing worth carrying over. */
const MERGE_SKIP_TABLES = new Set(["members", "user", "session", "account", "verification", "twoFactor", "_migrations", "nearby_peers", "nearby_signals", "meeting_peers", "meeting_invites", "meeting_signals", "rate_limits", "password_resets"]);

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

async function mergeTargets(sql: Awaited<ReturnType<typeof db>>): Promise<{ table: string; column: string }[]> {
  const rows = await sql.query<Row>(
    `select c.table_name, c.column_name
       from information_schema.columns c
       join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
      where c.table_schema = current_schema() and t.table_type = 'BASE TABLE'
        and c.data_type = 'text' and c.column_name = any($1)
      order by c.table_name, c.column_name`,
    [REF_COLUMNS],
  );
  return rows.map((row) => ({ table: str(row, "table_name"), column: str(row, "column_name") })).filter((item) => !MERGE_SKIP_TABLES.has(item.table));
}

async function loadMergePair(userId: string, fromId: string, intoId: string) {
  const sql = await db();
  const actor = requireActive(await loadMember(sql, userId));
  if (actor.role !== "super_admin") throw new Error("Only a Super Admin can merge accounts.");
  if (!fromId || !intoId || fromId === intoId) throw new Error("Choose two different accounts.");
  if (actor.userId === fromId) throw new Error("Sign in as the account you want to keep, then merge the other one into it.");
  const from = await loadMember(sql, fromId);
  const into = await loadMember(sql, intoId);
  if (!from || !into) throw new Error("Account not found.");
  if (into.status !== "active") throw new Error("The account you keep must be active.");
  return { sql, actor, from, into };
}

export async function previewMemberMerge(userId: string, input: { fromUserId: string; intoUserId: string }) {
  const { sql, from, into } = await loadMergePair(userId, input.fromUserId, input.intoUserId);
  const targets = await mergeTargets(sql);
  const counts: { table: string; column: string; rows: number }[] = [];
  for (const target of targets) {
    const found = await sql.query<Row>(`select count(*)::int as n from ${quote(target.table)} where ${quote(target.column)} = $1`, [from.userId]);
    const rows = num(found[0] ?? {}, "n");
    if (rows > 0) counts.push({ ...target, rows });
  }
  const accounts = await sql.query<Row>(`select "providerId" from "account" where "userId" = $1`, [from.userId]);
  const providers = accounts.map((row) => str(row, "providerId"));
  return {
    from: { userId: from.userId, name: from.name, email: from.email, role: from.role },
    into: { userId: into.userId, name: into.name, email: into.email, role: into.role },
    moves: counts,
    signInMethodsMoved: providers.filter((name) => name !== "credential"),
    passwordDropped: providers.includes("credential"),
  };
}

/**
 * Moves everything the source account owns onto the account being kept, then
 * deletes the source. Each step is safe to repeat and the source account is
 * only deleted last, so a failure part-way leaves nothing lost; run it again.
 */
export async function mergeMembers(userId: string, input: { fromUserId: string; intoUserId: string; confirmEmail: string }) {
  const { sql, actor, from, into } = await loadMergePair(userId, input.fromUserId, input.intoUserId);
  if (input.confirmEmail.trim().toLowerCase() !== from.email.trim().toLowerCase()) throw new Error("Type the email of the account being merged away to confirm.");

  // 1. Sign-in methods (GitHub, Google, X) now log in to the kept account. A password
  //    on the old account is dropped so the kept account never has two.
  await sql.query(`delete from "account" where "userId" = $1 and "providerId" = 'credential'`, [from.userId]);
  await sql.query(`update "account" set "userId" = $1 where "userId" = $2`, [into.userId, from.userId]);

  // 2. Everything the old account created or owns.
  let moved = 0;
  for (const target of await mergeTargets(sql)) {
    const table = quote(target.table);
    const column = quote(target.column);
    try {
      const rows = await sql.query<Row>(`with u as (update ${table} set ${column} = $1 where ${column} = $2 returning 1) select count(*)::int as n from u`, [into.userId, from.userId]);
      moved += num(rows[0] ?? {}, "n");
    } catch (error) {
      // Both accounts already have the same row (for example the same channel membership): keep the kept account's.
      if (!/duplicate key|unique/i.test(error instanceof Error ? error.message : String(error))) throw error;
      await sql.query(`delete from ${table} where ${column} = $1`, [from.userId]);
    }
  }

  // 3. Keep the better profile details.
  await sql`
    update members set
      avatar_url = coalesce(nullif(avatar_url, ''), (select nullif(avatar_url, '') from members where user_id = ${from.userId})),
      phone = case when phone = '' then (select phone from members where user_id = ${from.userId}) else phone end,
      location = case when location = '' then (select location from members where user_id = ${from.userId}) else location end,
      bio = case when bio = '' then (select bio from members where user_id = ${from.userId}) else bio end,
      updated_at = now()
    where user_id = ${into.userId}
  `;

  // 4. Last: remove the old account (its sessions and member row go with it).
  await sql.query(`delete from "user" where "id" = $1`, [from.userId]);
  await logActivity(sql, actor.userId, "member.merge", "member", into.userId, `Merged ${from.email} into ${into.email}`);
  return { moved, kept: into.email, removed: from.email };
}
