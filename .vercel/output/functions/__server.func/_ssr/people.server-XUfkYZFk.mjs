import { t as hashPassword$1 } from "./password-VlpK0Xix.mjs";
import { l as resolveDeploymentMode } from "./db-DvjccJjn.mjs";
import { d as isAdmin, f as isRole, p as likePattern, y as uid } from "./pure-CVtbND6U.mjs";
import { C as mapMember, D as queryTasks, E as queryProjects, M as visibleProjectIds, O as requireActive, T as num, _ as loadMember, c as cleanStatus, f as identity, h as joinPublicChannels, i as bool, k as str, l as dateOrNull, m as instant, p as inList, t as assertAdmin, u as db, v as logActivity, w as notify } from "./kit.server-CcldLS29.mjs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/people.server-XUfkYZFk.js
function setupMode(env = process.env) {
	if (env.SETUP_TOKEN?.trim()) return "token";
	return resolveDeploymentMode({
		explicit: env.DEPLOYMENT_MODE,
		hasDatabaseUrl: Boolean(env.DATABASE_URL?.trim())
	}) === "hosted" ? "locked" : "open";
}
function digest(value) {
	return createHash("sha256").update(value).digest();
}
/** Throws unless setup is allowed for this request. Constant-time token check. */
function assertSetupAllowed(supplied, env = process.env) {
	const mode = setupMode(env);
	if (mode === "open") return;
	if (mode === "locked") throw new Error("Setup is locked. The site owner must set SETUP_TOKEN on the server first.");
	const expected = env.SETUP_TOKEN?.trim() ?? "";
	if (!supplied || !timingSafeEqual(digest(supplied.trim()), digest(expected))) throw new Error("The setup code is not correct.");
}
async function workspaceName(sql) {
	const rows = await sql`select name from workspace_settings where id = 1`;
	return rows[0] ? str(rows[0], "name") : "PINCODE IT";
}
async function bootWorkspace(userId) {
	const sql = await db();
	const who = await identity(sql, userId);
	let member = await loadMember(sql, userId);
	const name = await workspaceName(sql);
	if (!member) {
		const countRows = await sql`select count(*)::int as n from members`;
		const total = num(countRows[0] ?? {}, "n");
		if (total === 0) return {
			needsSetup: true,
			setupMode: setupMode(),
			suggestedName: who.name,
			suggestedEmail: who.email,
			workspaceName: name,
			member: null,
			unread: 0,
			online: [],
			running: null
		};
		const invite = (await sql`
      select * from invites
      where lower(email) = lower(${who.email}) and accepted_at is null
      order by created_at desc
      limit 1
    `)[0];
		const role = invite && isRole(str(invite, "role")) ? str(invite, "role") : "viewer";
		const status = invite ? "active" : "pending";
		const colors = [
			"cyan",
			"amber",
			"slate",
			"ok",
			"danger"
		];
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
		}
		member = await loadMember(sql, userId);
		const admins = await sql`select user_id from members where role in ('super_admin', 'admin') and status = 'active'`;
		for (const admin of admins) {
			if (str(admin, "user_id") === userId) continue;
			await notify(sql, str(admin, "user_id"), "access", status === "active" ? "Invite accepted" : "Access request", `${member?.name ?? who.name} ${status === "active" ? "joined" : "is waiting for approval"}`, "/admin/users");
		}
	} else if (member.status === "active") {
		await sql`update members set last_active_at = now() where user_id = ${userId}`;
		await joinPublicChannels(sql, userId);
	}
	const unreadRows = await sql`select count(*)::int as n from notifications where user_id = ${userId} and read_at is null`;
	const onlineRows = await sql`
    select user_id, name from members
    where status = 'active' and last_active_at > now() - interval '70 seconds'
    order by name
  `;
	const running = (await sql`
    select te.id, te.started_at, te.task_id, te.project_id,
      coalesce(t.title, '') as task_title,
      coalesce(p.name, '') as project_name
    from time_entries te
    left join tasks t on t.id = te.task_id
    left join projects p on p.id = te.project_id
    where te.user_id = ${userId} and te.running = true
    order by te.started_at desc
    limit 1
  `)[0];
	return {
		needsSetup: false,
		suggestedName: who.name,
		suggestedEmail: who.email,
		workspaceName: name,
		member,
		unread: num(unreadRows[0] ?? {}, "n"),
		online: onlineRows.map((row) => ({
			userId: str(row, "user_id"),
			name: str(row, "name")
		})),
		running: running ? {
			id: str(running, "id"),
			startedAt: instant(running.started_at),
			taskId: str(running, "task_id") || null,
			projectId: str(running, "project_id") || null,
			taskTitle: str(running, "task_title"),
			projectName: str(running, "project_name")
		} : null
	};
}
async function completeSetup(userId, input) {
	assertSetupAllowed(input.setupToken);
	const sql = await db();
	const countRows = await sql`select count(*)::int as n from members`;
	if (num(countRows[0] ?? {}, "n") > 0) throw new Error("This workspace is already set up.");
	const who = await identity(sql, userId);
	const display = input.name.trim().slice(0, 80) || who.name;
	const company = input.workspaceName.trim().slice(0, 80) || "PINCODE IT";
	await sql`
    insert into members (user_id, name, email, job_title, department, role, status, avatar_color, last_active_at)
    values (${userId}, ${display}, ${who.email}, ${input.jobTitle.trim().slice(0, 80)}, ${input.department.trim().slice(0, 80) || "General"}, ${"super_admin"}, ${"active"}, ${"cyan"}, now())
  `;
	await sql`update workspace_settings set name = ${company} where id = 1`;
	for (const [channelName, description] of [
		["general", "Company-wide conversation"],
		["announcements", "Lead announcements"],
		["development", "Engineering discussion"],
		["bug-reports", "Defects that need a home"],
		["design", "Interface and brand"]
	]) {
		const id = uid("chn");
		await sql`
      insert into channels (id, name, kind, description, is_private, created_by)
      values (${id}, ${channelName}, ${"channel"}, ${description}, false, ${userId})
    `;
		await sql`insert into channel_members (channel_id, user_id, last_read_at) values (${id}, ${userId}, now())`;
	}
	await logActivity(sql, userId, "workspace.setup", "workspace", "1", `Created workspace ${company}`);
	return bootWorkspace(userId);
}
async function updateMe(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	await sql`
    update members set name = ${(input.name ?? member.name).trim().slice(0, 80) || member.name}, job_title = ${(input.jobTitle ?? member.jobTitle).trim().slice(0, 80)}, department = ${(input.department ?? member.department).trim().slice(0, 80) || "General"},
      notify_tasks = ${input.notifyTasks ?? member.notifyTasks}, notify_mentions = ${input.notifyMentions ?? member.notifyMentions}, notify_files = ${input.notifyFiles ?? member.notifyFiles},
      updated_at = now()
    where user_id = ${userId}
  `;
	return loadMember(sql, userId);
}
async function listMembers(userId) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	return (await sql`select * from members order by status, name`).map(mapMember);
}
async function updateMember(userId, input) {
	const sql = await db();
	const actor = requireActive(await loadMember(sql, userId));
	assertAdmin(actor);
	const target = await loadMember(sql, input.userId);
	if (!target) throw new Error("Member not found.");
	const role = input.role ? isRole(input.role) ? input.role : (() => {
		throw new Error("Invalid role.");
	})() : target.role;
	const status = input.status ?? target.status;
	if (![
		"active",
		"pending",
		"suspended"
	].includes(status)) throw new Error("Invalid status.");
	if (target.userId === actor.userId && role !== "super_admin") {
		const others = await sql`select count(*)::int as n from members where role = 'super_admin' and status = 'active' and user_id <> ${actor.userId}`;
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
	await logActivity(sql, actor.userId, "member.update", "member", target.userId, `${target.name} is now ${role} (${status})`);
	if (status !== target.status || role !== target.role) await notify(sql, target.userId, "access", "Account updated", `Your role is ${role} and your status is ${status}.`, "/my");
	return loadMember(sql, target.userId);
}
async function inviteMember(userId, input) {
	const sql = await db();
	const actor = requireActive(await loadMember(sql, userId));
	assertAdmin(actor);
	const email = input.email.trim().toLowerCase();
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email.");
	if (!isRole(input.role) || input.role === "super_admin") throw new Error("Choose a role other than super admin.");
	if ((await sql`select user_id from members where lower(email) = ${email} limit 1`)[0]) throw new Error("That person already has an account.");
	await sql`delete from invites where lower(email) = ${email} and accepted_at is null`;
	const id = uid("inv");
	await sql`
    insert into invites (id, email, role, name, invited_by)
    values (${id}, ${email}, ${input.role}, ${(input.name ?? "").trim().slice(0, 80)}, ${actor.userId})
  `;
	await logActivity(sql, actor.userId, "member.invite", "invite", id, `Invited ${email} as ${input.role}`);
	return {
		id,
		email,
		role: input.role
	};
}
async function listInvites(userId) {
	const sql = await db();
	assertAdmin(requireActive(await loadMember(sql, userId)));
	return (await sql`select * from invites where accepted_at is null order by created_at desc`).map((row) => ({
		id: str(row, "id"),
		email: str(row, "email"),
		role: str(row, "role"),
		name: str(row, "name"),
		createdAt: instant(row.created_at)
	}));
}
async function revokeInvite(userId, id) {
	const sql = await db();
	assertAdmin(requireActive(await loadMember(sql, userId)));
	await sql`delete from invites where id = ${id} and accepted_at is null`;
	return { ok: true };
}
async function listDepartments(userId) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	return (await sql`
    select department, count(*)::int as members
    from members where status <> 'suspended'
    group by department order by department
  `).map((row) => ({
		department: str(row, "department") || "General",
		members: num(row, "members")
	}));
}
async function renameDepartment(userId, input) {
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
async function scopeClause(sql, member, column) {
	const scope = await visibleProjectIds(sql, member);
	if (scope === "all") return {
		clause: "true",
		params: []
	};
	return inList(scope, column, 1);
}
async function dashboard(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const from = input.from ? dateOrNull(input.from) : null;
	const to = input.to ? dateOrNull(input.to) : null;
	if (input.projectId) {
		if (!(await queryProjects(sql, "p.id = $1", [input.projectId]))[0]) throw new Error("Project not found.");
		const { canSeeProject } = await import("./kit.server-CcldLS29.mjs").then((n) => n.g).then((n) => n.g);
		if (!await canSeeProject(sql, member, input.projectId)) throw new Error("You do not have access to that project.");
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
	const overdue = tasks.filter((task) => task.dueDate && task.dueDate < (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) && task.status !== "completed");
	const upcoming = tasks.filter((task) => task.dueDate && task.status !== "completed" && task.dueDate >= (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)).slice(0, 8);
	const weekAgo = (/* @__PURE__ */ new Date(Date.now() - 6048e5)).toISOString();
	const completedWeek = tasks.filter((task) => task.status === "completed" && task.updatedAt >= weekAgo).length;
	const byStatusMap = /* @__PURE__ */ new Map();
	for (const task of tasks) byStatusMap.set(task.status, (byStatusMap.get(task.status) ?? 0) + 1);
	const byProjectStatus = /* @__PURE__ */ new Map();
	for (const project of projects) byProjectStatus.set(project.status, (byProjectStatus.get(project.status) ?? 0) + 1);
	const workloadMap = /* @__PURE__ */ new Map();
	for (const task of tasks) {
		if (!task.assigneeId || task.status === "completed") continue;
		const current = workloadMap.get(task.assigneeId) ?? {
			name: task.assigneeName || "Unassigned",
			open: 0
		};
		current.open += 1;
		workloadMap.set(task.assigneeId, current);
	}
	await scopeClause(sql, member, "coalesce(f.project_id, '')");
	const fileParams = [member.userId];
	let fileWhere = `(f.owner_id = $1 or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1)`;
	if (isAdmin(member.role)) {
		fileWhere = `(true`;
		fileParams.length = 0;
	} else if (await visibleProjectIds(sql, member) !== "all") {
		const ids = await visibleProjectIds(sql, member);
		if (ids.length) {
			const filter = inList(ids, "f.project_id", 2);
			fileParams.push(...filter.params);
			fileWhere += ` or ${filter.clause}`;
		}
	}
	fileWhere += ") and f.trashed_at is null";
	const recentFiles = await sql.query(`select f.id, f.name, f.size_bytes, f.updated_at, f.owner_id, coalesce(m.name, '') as owner_name, f.folder_id, f.project_id, f.mime, f.starred, f.version, f.trashed_at
     from files f left join members m on m.user_id = f.owner_id
     where ${fileWhere}
     order by f.updated_at desc limit 6`, fileParams);
	const recentMessages = await sql.query(`select msg.id, msg.body, msg.created_at, msg.channel_id, c.name as channel_name, m.name as author
     from messages msg
     join channels c on c.id = msg.channel_id
     join channel_members cm on cm.channel_id = c.id and cm.user_id = $1
     left join members m on m.user_id = msg.user_id
     where msg.deleted_at is null
     order by msg.created_at desc limit 6`, [member.userId]);
	const activity = await activityFeed(userId);
	await scanDeadlines(sql, tasks);
	const activeMembers = isAdmin(member.role) ? num((await sql`select count(*)::int as n from members where status = 'active'`)[0] ?? {}, "n") : new Set(tasks.map((task) => task.assigneeId).filter(Boolean)).size;
	return {
		stats: {
			totalProjects: projects.filter((project) => project.status !== "archived").length,
			activeProjects: projects.filter((project) => project.status === "active").length,
			completedProjects: projects.filter((project) => project.status === "completed").length,
			totalTasks: tasks.length,
			inProgress: tasks.filter((task) => task.status === "in_progress").length,
			overdue: overdue.length,
			completedWeek,
			members: activeMembers
		},
		tasksByStatus: [...byStatusMap.entries()].map(([status, count]) => ({
			status,
			count
		})),
		projectsByStatus: [...byProjectStatus.entries()].map(([status, count]) => ({
			status,
			count
		})),
		projects: projects.slice(0, 8),
		mine,
		upcoming,
		overdue: overdue.slice(0, 8),
		workload: [...workloadMap.entries()].map(([id, value]) => ({
			userId: id,
			name: value.name,
			open: value.open
		})),
		recentFiles: recentFiles.map((row) => ({
			id: str(row, "id"),
			name: str(row, "name"),
			sizeBytes: num(row, "size_bytes"),
			ownerName: str(row, "owner_name"),
			updatedAt: instant(row.updated_at)
		})),
		recentMessages: recentMessages.map((row) => ({
			id: str(row, "id"),
			body: str(row, "body").slice(0, 180),
			channel: str(row, "channel_name"),
			channelId: str(row, "channel_id"),
			author: str(row, "author"),
			createdAt: instant(row.created_at)
		})),
		activity: activity.slice(0, 12),
		github: await recentGithub(sql)
	};
}
async function scanDeadlines(sql, tasks) {
	const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	for (const task of tasks) {
		if (!task.assigneeId || !task.dueDate || task.status === "completed") continue;
		if (task.dueDate > today && task.dueDate !== today) {
			const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
			if (task.dueDate > tomorrow) continue;
		}
		const kind = task.dueDate < today ? "overdue" : "due";
		if ((await sql`
      select id from notifications
      where user_id = ${task.assigneeId} and kind = ${kind} and href = ${"/tasks?task=" + task.id}
        and created_at > now() - interval '20 hours'
      limit 1
    `)[0]) continue;
		const prefs = await sql`select notify_tasks from members where user_id = ${task.assigneeId}`;
		if (prefs[0] && !bool(prefs[0], "notify_tasks")) continue;
		await notify(sql, task.assigneeId, kind, kind === "overdue" ? "Task overdue" : "Deadline approaching", task.title, `/tasks?task=${task.id}`);
	}
}
async function recentGithub(sql) {
	return (await sql`select id, event, repo, summary, created_at from github_events order by created_at desc limit 6`).map((row) => ({
		id: str(row, "id"),
		event: str(row, "event"),
		repo: str(row, "repo"),
		summary: str(row, "summary"),
		createdAt: instant(row.created_at)
	}));
}
async function activityFeed(userId) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const scope = await visibleProjectIds(sql, member);
	const params = [];
	let where = "true";
	if (scope !== "all") {
		const filter = inList(scope, "a.project_id", 1);
		params.push(...filter.params);
		where = `(a.project_id is null or ${filter.clause} or a.user_id = $${filter.next})`;
		params.push(member.userId);
	}
	return (await sql.query(`select a.*, coalesce(m.name, 'Someone') as actor
     from activity a left join members m on m.user_id = a.user_id
     where ${where}
     order by a.created_at desc limit 40`, params)).map((row) => ({
		id: str(row, "id"),
		action: str(row, "action"),
		entity: str(row, "entity"),
		entityId: str(row, "entity_id"),
		detail: str(row, "detail"),
		projectId: str(row, "project_id") || null,
		actor: str(row, "actor"),
		createdAt: instant(row.created_at)
	}));
}
async function searchAll(userId, q) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const query = q.trim();
	if (query.length < 2) return {
		projects: [],
		tasks: [],
		documents: [],
		files: [],
		messages: []
	};
	const like = likePattern(query);
	const scope = await scopeClause(sql, member, "p.id");
	const projects = await queryProjects(sql, `${scope.clause} and (p.name ilike $${scope.params.length + 1} or p.code ilike $${scope.params.length + 1})`, [...scope.params, like]);
	const taskScope = await scopeClause(sql, member, "t.project_id");
	const tasks = await queryTasks(sql, `${taskScope.clause} and t.parent_id is null and (t.title ilike $${taskScope.params.length + 1} or t.description ilike $${taskScope.params.length + 1})`, [...taskScope.params, like]);
	const docs = await sql.query(`select d.id, d.title, d.category, d.project_id from documents d
     where (d.title ilike $1 or d.body ilike $1)
       and ($2::boolean or d.project_id is null or d.project_id = any($3::text[]))
     order by d.updated_at desc limit 8`, [
		like,
		isAdmin(member.role),
		isAdmin(member.role) ? [] : await visibleProjectIds(sql, member)
	]);
	const files = await sql.query(`select f.id, f.name from files f
     where f.trashed_at is null and f.name ilike $1
       and (f.owner_id = $2 or $3::boolean or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $2) or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $2))
     order by f.updated_at desc limit 8`, [
		like,
		member.userId,
		isAdmin(member.role)
	]);
	const messages = await sql.query(`select msg.id, msg.body, msg.channel_id, c.name as channel_name
     from messages msg
     join channels c on c.id = msg.channel_id
     join channel_members cm on cm.channel_id = c.id and cm.user_id = $2
     where msg.deleted_at is null and msg.body ilike $1
     order by msg.created_at desc limit 8`, [like, member.userId]);
	return {
		projects: projects.slice(0, 8).map((project) => ({
			id: project.id,
			label: project.name,
			hint: project.code
		})),
		tasks: tasks.slice(0, 8).map((task) => ({
			id: task.id,
			label: task.title,
			hint: task.projectCode
		})),
		documents: docs.map((row) => ({
			id: str(row, "id"),
			label: str(row, "title"),
			hint: str(row, "category")
		})),
		files: files.map((row) => ({
			id: str(row, "id"),
			label: str(row, "name"),
			hint: "File"
		})),
		messages: messages.map((row) => ({
			id: str(row, "channel_id"),
			label: str(row, "body").slice(0, 80),
			hint: `#${str(row, "channel_name")}`
		}))
	};
}
async function listNotifications(userId) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	return (await sql`select * from notifications where user_id = ${userId} order by created_at desc limit 80`).map((row) => ({
		id: str(row, "id"),
		kind: str(row, "kind"),
		title: str(row, "title"),
		body: str(row, "body"),
		href: str(row, "href"),
		readAt: row.read_at == null ? null : instant(row.read_at),
		createdAt: instant(row.created_at)
	}));
}
async function markNotification(userId, id) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	await sql`update notifications set read_at = now() where id = ${id} and user_id = ${userId} and read_at is null`;
	return { ok: true };
}
async function markAllNotifications(userId) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	await sql`update notifications set read_at = now() where user_id = ${userId} and read_at is null`;
	return { ok: true };
}
async function issuePasswordReset(actorId, targetUserId) {
	const sql = await db();
	const actor = requireActive(await loadMember(sql, actorId));
	assertAdmin(actor);
	if (!(await sql`select user_id from members where user_id = ${targetUserId} limit 1`)[0]) throw new Error("Member not found.");
	const token = randomBytes(24).toString("hex");
	const tokenHash = createHash("sha256").update(token).digest("hex");
	await sql`
    insert into password_resets (id, user_id, token_hash, created_by, expires_at)
    values (${uid("pwr")}, ${targetUserId}, ${tokenHash}, ${actor.userId}, now() + interval '2 hours')
  `;
	await logActivity(sql, actor.userId, "auth.reset-issue", "member", targetUserId, "Issued a password reset");
	return {
		token,
		expiresInHours: 2
	};
}
async function completePasswordReset(input) {
	const password = input.password ?? "";
	const token = (input.token ?? "").trim();
	if (token.length < 16) throw new Error("Reset link is invalid or expired.");
	if (password.length < 12 || password.length > 128) throw new Error("Use a password of 12 to 128 characters.");
	const sql = await db();
	const rows = await sql`
    select * from password_resets
    where token_hash = ${createHash("sha256").update(token).digest("hex")} and used_at is null and expires_at > now()
    limit 1
  `;
	if (!rows[0]) throw new Error("Reset link is invalid or expired.");
	const userId = str(rows[0], "user_id");
	const hash = await hashPassword$1(password);
	const accounts = await sql`select id from "account" where "userId" = ${userId} and "providerId" = 'credential' limit 1`;
	if (!accounts[0]) throw new Error("This account does not use a password. Sign in with the original provider.");
	await sql`update "account" set "password" = ${hash}, "updatedAt" = now() where "id" = ${str(accounts[0], "id")}`;
	await sql`update password_resets set used_at = now() where id = ${str(rows[0], "id")}`;
	await sql`delete from "session" where "userId" = ${userId}`;
	return { ok: true };
}
//#endregion
export { activityFeed, bootWorkspace, completePasswordReset, completeSetup, dashboard, inviteMember, issuePasswordReset, listDepartments, listInvites, listMembers, listNotifications, markAllNotifications, markNotification, renameDepartment, revokeInvite, searchAll, updateMe, updateMember };
