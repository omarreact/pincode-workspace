import { a as addDays, d as isAdmin, g as projectCode, s as canManageProjects, v as recurDays, y as uid } from "./pure-CVtbND6U.mjs";
import { A as strOrNull, D as queryTasks, E as queryProjects, M as visibleProjectIds, O as requireActive, T as num, _ as loadMember, a as canSeeProject, c as cleanStatus, j as taskEvent, k as str, l as dateOrNull, m as instant, n as assertSeeProject, o as cleanColor, p as inList, r as assertWrite, s as cleanPriority, t as assertAdmin, u as db, v as logActivity, w as notify } from "./kit.server-CcldLS29.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/work.server-C9TL2ZjA.js
function slug(name) {
	return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "project";
}
async function assertManage(sql, member, projectId) {
	if (isAdmin(member.role)) return;
	if (!canManageProjects(member.role)) throw new Error("You cannot manage projects.");
	if (projectId && !await canSeeProject(sql, member, projectId)) throw new Error("You can only manage projects you belong to.");
}
async function listProjects(userId, status) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const scope = await visibleProjectIds(sql, member);
	const params = [];
	let where = "true";
	if (scope !== "all") {
		const filter = inList(scope, "p.id", 1);
		params.push(...filter.params);
		where = filter.clause;
	}
	if (status) {
		params.push(cleanStatus(status, "project"));
		where += ` and p.status = $${params.length}`;
	}
	return queryProjects(sql, where, params);
}
async function getProject(userId, id) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	await assertSeeProject(sql, member, id);
	const project = (await queryProjects(sql, "p.id = $1", [id]))[0];
	if (!project) throw new Error("Project not found.");
	const members = await sql`
    select m.user_id, m.name, m.role, m.job_title, m.department, pm.member_role
    from project_members pm join members m on m.user_id = pm.user_id
    where pm.project_id = ${id}
    order by m.name
  `;
	const milestones = await sql`select * from milestones where project_id = ${id} order by due_date nulls last`;
	const activity = await sql`
    select a.detail, a.action, a.created_at, coalesce(m.name, '') as actor
    from activity a left join members m on m.user_id = a.user_id
    where a.project_id = ${id}
    order by a.created_at desc limit 20
  `;
	const channel = await sql`select id from channels where project_id = ${id} order by created_at asc limit 1`;
	return {
		project,
		members: members.map((row) => ({
			userId: str(row, "user_id"),
			name: str(row, "name"),
			role: str(row, "role"),
			jobTitle: str(row, "job_title"),
			department: str(row, "department"),
			memberRole: str(row, "member_role")
		})),
		milestones: milestones.map((row) => ({
			id: str(row, "id"),
			title: str(row, "title"),
			description: str(row, "description"),
			dueDate: strOrNull(row, "due_date")?.slice(0, 10) ?? null,
			status: str(row, "status")
		})),
		activity: activity.map((row) => ({
			action: str(row, "action"),
			detail: str(row, "detail"),
			actor: str(row, "actor"),
			createdAt: instant(row.created_at)
		})),
		channelId: channel[0] ? str(channel[0], "id") : null
	};
}
async function makeProjectChannel(sql, projectId, name, userId, isSample) {
	const id = uid("chn");
	let channelName = slug(name);
	if ((await sql`select id from channels where name = ${channelName} limit 1`)[0]) channelName = `${channelName}-${id.slice(-4)}`;
	await sql`
    insert into channels (id, name, kind, project_id, description, is_private, is_sample, created_by)
    values (${id}, ${channelName}, ${"project"}, ${projectId}, ${"Project channel"}, true, ${isSample}, ${userId})
  `;
	const people = await sql`select user_id from project_members where project_id = ${projectId}`;
	for (const person of people) await sql`
      insert into channel_members (channel_id, user_id) values (${id}, ${str(person, "user_id")})
      on conflict (channel_id, user_id) do nothing
    `;
	return id;
}
async function createProject(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	await assertManage(sql, member);
	const name = input.name.trim().slice(0, 120);
	if (!name) throw new Error("Project name is required.");
	const id = uid("prj");
	let code = projectCode(name);
	for (let attempt = 0; attempt < 5; attempt += 1) {
		if (!(await sql`select id from projects where code = ${code} limit 1`)[0]) break;
		code = projectCode(name);
	}
	const repo = (input.githubRepo ?? "").trim();
	if (repo && !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error("GitHub repository must look like owner/name.");
	await sql`
    insert into projects (
      id, code, name, description, icon, color, owner_id, status, priority, category,
      start_date, target_date, technologies, github_repo
    ) values (
      ${id}, ${code}, ${name}, ${(input.description ?? "").slice(0, 4e3)},
      ${(input.icon ?? "folder").slice(0, 40)}, ${cleanColor(input.color ?? "cyan")}, ${member.userId},
      ${cleanStatus(input.status ?? "planning", "project")}, ${cleanPriority(input.priority ?? "medium")},
      ${(input.category ?? "Web").slice(0, 40)},
      ${dateOrNull(input.startDate)}, ${dateOrNull(input.targetDate)},
      ${(input.technologies ?? "").slice(0, 240)}, ${repo}
    )
  `;
	const memberIds = /* @__PURE__ */ new Set([member.userId, ...input.memberIds ?? []]);
	for (const personId of memberIds) {
		if (!(await sql`select user_id from members where user_id = ${personId} and status = 'active' limit 1`)[0]) continue;
		await sql`
      insert into project_members (project_id, user_id, member_role)
      values (${id}, ${personId}, ${personId === member.userId ? "owner" : "member"})
      on conflict (project_id, user_id) do nothing
    `;
		if (personId !== member.userId) await notify(sql, personId, "project", "Added to a project", name, `/projects/${id}`);
	}
	await makeProjectChannel(sql, id, name, member.userId, false);
	await logActivity(sql, member.userId, "project.create", "project", id, `Created ${name}`, id);
	return getProject(userId, id);
}
async function updateProject(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	await assertManage(sql, member, input.id);
	const current = await queryProjects(sql, "p.id = $1", [input.id]);
	if (!current[0]) throw new Error("Project not found.");
	const project = current[0];
	const repo = input.githubRepo !== void 0 ? input.githubRepo.trim() : project.githubRepo;
	if (repo && !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error("GitHub repository must look like owner/name.");
	const status = input.status ? cleanStatus(input.status, "project") : project.status;
	await sql`
    update projects set
      name = ${input.name?.trim().slice(0, 120) || project.name},
      description = ${input.description !== void 0 ? input.description.slice(0, 4e3) : project.description},
      status = ${status},
      priority = ${input.priority ? cleanPriority(input.priority) : project.priority},
      category = ${(input.category ?? project.category).slice(0, 40)},
      start_date = ${input.startDate !== void 0 ? dateOrNull(input.startDate) : project.startDate},
      target_date = ${input.targetDate !== void 0 ? dateOrNull(input.targetDate) : project.targetDate},
      technologies = ${(input.technologies ?? project.technologies).slice(0, 240)},
      github_repo = ${repo},
      icon = ${(input.icon ?? project.icon).slice(0, 40)},
      color = ${cleanColor(input.color ?? project.color)},
      updated_at = now()
    where id = ${project.id}
  `;
	if (status !== project.status) {
		await logActivity(sql, member.userId, "project.status", "project", project.id, `${project.name} is now ${status}`, project.id);
		const people = await sql`select user_id from project_members where project_id = ${project.id}`;
		for (const person of people) {
			const personId = str(person, "user_id");
			if (personId === member.userId) continue;
			await notify(sql, personId, "project", "Project status changed", `${project.name} is now ${status}`, `/projects/${project.id}`);
		}
	}
	return getProject(userId, project.id);
}
async function setProjectMembers(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	await assertManage(sql, member, input.projectId);
	const ids = new Set(input.userIds);
	ids.add((await queryProjects(sql, "p.id = $1", [input.projectId]))[0]?.ownerId || member.userId);
	await sql`delete from project_members where project_id = ${input.projectId}`;
	const kept = /* @__PURE__ */ new Set();
	for (const personId of ids) {
		if (!(await sql`select user_id from members where user_id = ${personId} and status = 'active' limit 1`)[0]) continue;
		kept.add(personId);
		await sql`
      insert into project_members (project_id, user_id, member_role) values (${input.projectId}, ${personId}, ${"member"})
    `;
	}
	const channels = await sql`select id from channels where project_id = ${input.projectId}`;
	for (const channel of channels) {
		const channelId = str(channel, "id");
		if (kept.size) {
			const keep = [...kept];
			const clause = keep.map((_, index) => `$${index + 2}`).join(", ");
			await sql.query(`delete from channel_members where channel_id = $1 and user_id not in (${clause})`, [channelId, ...keep]);
		}
		for (const personId of kept) await sql`insert into channel_members (channel_id, user_id) values (${channelId}, ${personId}) on conflict do nothing`;
	}
	await logActivity(sql, member.userId, "project.members", "project", input.projectId, "Updated project members", input.projectId);
	return getProject(userId, input.projectId);
}
async function listTemplates(userId) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	return (await sql`select * from project_templates order by name`).map((row) => ({
		id: str(row, "id"),
		name: str(row, "name"),
		description: str(row, "description"),
		category: str(row, "category"),
		technologies: str(row, "technologies"),
		icon: str(row, "icon"),
		color: str(row, "color"),
		taskOutline: str(row, "task_outline")
	}));
}
async function saveTemplate(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	await assertManage(sql, member);
	const name = input.name.trim().slice(0, 120);
	if (!name) throw new Error("Template name is required.");
	await sql`
    insert into project_templates (id, name, description, category, technologies, color, task_outline, created_by)
    values (${uid("tpl")}, ${name}, ${(input.description ?? "").slice(0, 1e3)}, ${(input.category ?? "Web").slice(0, 40)},
      ${(input.technologies ?? "").slice(0, 240)}, ${cleanColor(input.color ?? "cyan")}, ${(input.taskOutline ?? "").slice(0, 4e3)}, ${member.userId})
  `;
	return listTemplates(userId);
}
async function deleteTemplate(userId, id) {
	const sql = await db();
	await assertManage(sql, requireActive(await loadMember(sql, userId)));
	await sql`delete from project_templates where id = ${id}`;
	return { ok: true };
}
async function createFromTemplate(userId, templateId) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const rows = await sql`select * from project_templates where id = ${templateId} limit 1`;
	if (!rows[0]) throw new Error("Template not found.");
	const template = rows[0];
	const created = await createProject(userId, {
		name: str(template, "name"),
		description: str(template, "description"),
		category: str(template, "category"),
		technologies: str(template, "technologies"),
		color: str(template, "color"),
		icon: str(template, "icon"),
		status: "planning",
		memberIds: [member.userId]
	});
	const lines = str(template, "task_outline").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 30);
	for (const line of lines) await createTask(userId, {
		projectId: created.project.id,
		title: line,
		status: "backlog"
	});
	return getProject(userId, created.project.id);
}
async function listMilestones(userId, projectId) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const scope = await visibleProjectIds(sql, member);
	const params = [];
	let where = "true";
	if (scope !== "all") {
		const filter = inList(scope, "project_id", 1);
		params.push(...filter.params);
		where = filter.clause;
	}
	if (projectId) {
		params.push(projectId);
		where += ` and project_id = $${params.length}`;
	}
	return (await sql.query(`select ms.*, p.name as project_name from milestones ms join projects p on p.id = ms.project_id where ${where} order by ms.due_date nulls last`, params)).map((row) => ({
		id: str(row, "id"),
		projectId: str(row, "project_id"),
		projectName: str(row, "project_name"),
		title: str(row, "title"),
		description: str(row, "description"),
		dueDate: strOrNull(row, "due_date")?.slice(0, 10) ?? null,
		status: str(row, "status")
	}));
}
async function saveMilestone(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	await assertSeeProject(sql, member, input.projectId);
	if (!isAdmin(member.role) && member.role !== "project_manager" && member.role !== "developer" && member.role !== "designer") throw new Error("You cannot edit milestones.");
	const title = input.title.trim().slice(0, 160);
	if (!title) throw new Error("Milestone title is required.");
	const status = input.status === "done" ? "done" : "open";
	if (input.id) {
		await sql`
      update milestones set title = ${title}, description = ${(input.description ?? "").slice(0, 1e3)},
        due_date = ${dateOrNull(input.dueDate)}, status = ${status}
      where id = ${input.id} and project_id = ${input.projectId}
    `;
		return { id: input.id };
	}
	const id = uid("mls");
	await sql`
    insert into milestones (id, project_id, title, description, due_date, status)
    values (${id}, ${input.projectId}, ${title}, ${(input.description ?? "").slice(0, 1e3)}, ${dateOrNull(input.dueDate)}, ${status})
  `;
	await logActivity(sql, member.userId, "milestone.create", "milestone", id, title, input.projectId);
	return { id };
}
async function deleteMilestone(userId, id) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	const rows = await sql`select project_id from milestones where id = ${id} limit 1`;
	if (!rows[0]) return { ok: true };
	await assertManage(sql, member, str(rows[0], "project_id"));
	await sql`delete from milestones where id = ${id}`;
	return { ok: true };
}
async function nextPosition(sql, projectId, status) {
	const rows = await sql`select coalesce(max(position), 0)::int as n from tasks where project_id = ${projectId} and status = ${status} and parent_id is null`;
	return num(rows[0] ?? {}, "n") + 1;
}
async function listTasks(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const scope = await visibleProjectIds(sql, member);
	const params = [];
	let where = "true";
	if (scope !== "all") {
		const filter = inList(scope, "t.project_id", 1);
		params.push(...filter.params);
		where = filter.clause;
	}
	if (input.parentId) {
		params.push(input.parentId);
		where += ` and t.parent_id = $${params.length}`;
	} else where += " and t.parent_id is null";
	if (input.projectId) {
		params.push(input.projectId);
		where += ` and t.project_id = $${params.length}`;
	}
	if (input.mine) {
		params.push(member.userId);
		where += ` and (t.assignee_id = $${params.length} or exists (select 1 from task_collaborators c where c.task_id = t.id and c.user_id = $${params.length}))`;
	} else if (input.assigneeId) {
		params.push(input.assigneeId);
		where += ` and t.assignee_id = $${params.length}`;
	}
	if (input.status) {
		params.push(cleanStatus(input.status, "task"));
		where += ` and t.status = $${params.length}`;
	}
	if (input.priority) {
		params.push(cleanPriority(input.priority));
		where += ` and t.priority = $${params.length}`;
	}
	if (input.kind) {
		params.push(input.kind === "bug" ? "bug" : "task");
		where += ` and t.kind = $${params.length}`;
	}
	if (input.q && input.q.trim()) {
		params.push(`%${input.q.trim().replace(/[%_\\]/g, "").slice(0, 80)}%`);
		where += ` and (t.title ilike $${params.length} or t.tags ilike $${params.length})`;
	}
	return queryTasks(sql, where, params);
}
async function getTask(userId, id) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const task = (await queryTasks(sql, "t.id = $1", [id]))[0];
	if (!task) throw new Error("Task not found.");
	await assertSeeProject(sql, member, task.projectId);
	const subtasks = await queryTasks(sql, "t.parent_id = $1", [id], "t.created_at asc");
	const comments = await sql`
    select c.*, coalesce(m.name, 'Teammate') as author from task_comments c
    left join members m on m.user_id = c.user_id
    where c.task_id = ${id} order by c.created_at
  `;
	const activity = await sql`
    select a.*, coalesce(m.name, '') as actor from task_activity a
    left join members m on m.user_id = a.user_id
    where a.task_id = ${id} order by a.created_at desc limit 40
  `;
	const deps = await sql`
    select d.depends_on_id, t.title, t.status from task_dependencies d
    join tasks t on t.id = d.depends_on_id where d.task_id = ${id}
  `;
	const collabs = await sql`
    select c.user_id, m.name from task_collaborators c left join members m on m.user_id = c.user_id where c.task_id = ${id}
  `;
	const files = await sql`
    select f.id, f.name, f.size_bytes from task_files tf join files f on f.id = tf.file_id where tf.task_id = ${id}
  `;
	return {
		task,
		subtasks,
		comments: comments.map((row) => ({
			id: str(row, "id"),
			userId: str(row, "user_id"),
			author: str(row, "author"),
			body: str(row, "body"),
			createdAt: instant(row.created_at)
		})),
		activity: activity.map((row) => ({
			id: str(row, "id"),
			action: str(row, "action"),
			detail: str(row, "detail"),
			actor: str(row, "actor"),
			createdAt: instant(row.created_at)
		})),
		dependencies: deps.map((row) => ({
			id: str(row, "depends_on_id"),
			title: str(row, "title"),
			status: str(row, "status")
		})),
		collaborators: collabs.map((row) => ({
			userId: str(row, "user_id"),
			name: str(row, "name")
		})),
		files: files.map((row) => ({
			id: str(row, "id"),
			name: str(row, "name"),
			sizeBytes: num(row, "size_bytes")
		}))
	};
}
async function assertDepsClear(sql, taskId) {
	const rows = await sql`
    select t.title from task_dependencies d join tasks t on t.id = d.depends_on_id
    where d.task_id = ${taskId} and t.status <> 'completed'
  `;
	if (rows[0]) throw new Error(`Blocked by unfinished dependency: ${str(rows[0], "title")}`);
}
async function createTask(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	await assertSeeProject(sql, member, input.projectId);
	const title = input.title.trim().slice(0, 200);
	if (!title) throw new Error("Task title is required.");
	const status = cleanStatus(input.status ?? "todo", "task");
	const id = uid("tsk");
	const position = await nextPosition(sql, input.projectId, status);
	const recur = [
		"daily",
		"weekly",
		"monthly"
	].includes(input.recur ?? "") ? input.recur ?? "" : "";
	await sql`
    insert into tasks (
      id, project_id, parent_id, title, description, kind, status, priority, assignee_id, creator_id,
      start_date, due_date, estimate_minutes, tags, recur, github_ref, position
    ) values (
      ${id}, ${input.projectId}, ${input.parentId ?? null}, ${title}, ${(input.description ?? "").slice(0, 8e3)},
      ${input.kind === "bug" ? "bug" : "task"}, ${status}, ${cleanPriority(input.priority ?? "medium")},
      ${input.assigneeId || null}, ${member.userId}, ${dateOrNull(input.startDate)}, ${dateOrNull(input.dueDate)},
      ${Math.max(0, Math.min(1e5, Math.round(input.estimateMinutes ?? 0)))},
      ${(input.tags ?? "").slice(0, 240)}, ${recur}, ${(input.githubRef ?? "").slice(0, 240)}, ${position}
    )
  `;
	for (const personId of input.collaboratorIds ?? []) await sql`insert into task_collaborators (task_id, user_id) values (${id}, ${personId}) on conflict do nothing`;
	await taskEvent(sql, id, member.userId, "created", title);
	await logActivity(sql, member.userId, "task.create", "task", id, title, input.projectId);
	if (input.assigneeId && input.assigneeId !== member.userId) {
		const prefs = await sql`select notify_tasks from members where user_id = ${input.assigneeId}`;
		if (!prefs[0] || prefs[0].notify_tasks !== false) await notify(sql, input.assigneeId, "task", "Task assigned to you", title, `/tasks?task=${id}`);
	}
	return getTask(userId, id);
}
async function updateTask(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	const task = (await queryTasks(sql, "t.id = $1", [input.id]))[0];
	if (!task) throw new Error("Task not found.");
	await assertSeeProject(sql, member, task.projectId);
	const status = input.status ? cleanStatus(input.status, "task") : task.status;
	if (status === "completed" && task.status !== "completed") await assertDepsClear(sql, task.id);
	const priority = input.priority ? cleanPriority(input.priority) : task.priority;
	const recur = input.recur !== void 0 ? [
		"daily",
		"weekly",
		"monthly",
		""
	].includes(input.recur) ? input.recur : task.recur : task.recur;
	await sql`
    update tasks set
      title = ${input.title?.trim().slice(0, 200) || task.title},
      description = ${input.description !== void 0 ? input.description.slice(0, 8e3) : task.description},
      status = ${status},
      priority = ${priority},
      assignee_id = ${input.assigneeId !== void 0 ? input.assigneeId || null : task.assigneeId},
      start_date = ${input.startDate !== void 0 ? dateOrNull(input.startDate) : task.startDate},
      due_date = ${input.dueDate !== void 0 ? dateOrNull(input.dueDate) : task.dueDate},
      estimate_minutes = ${input.estimateMinutes !== void 0 ? Math.max(0, Math.min(1e5, Math.round(input.estimateMinutes))) : task.estimateMinutes},
      actual_minutes = ${input.actualMinutes !== void 0 ? Math.max(0, Math.min(1e5, Math.round(input.actualMinutes))) : task.actualMinutes},
      tags = ${input.tags !== void 0 ? input.tags.slice(0, 240) : task.tags},
      recur = ${recur},
      github_ref = ${input.githubRef !== void 0 ? input.githubRef.slice(0, 240) : task.githubRef},
      kind = ${input.kind ? input.kind === "bug" ? "bug" : "task" : task.kind},
      position = ${input.position !== void 0 ? Math.round(input.position) : task.position},
      updated_at = now()
    where id = ${task.id}
  `;
	if (input.collaboratorIds) {
		await sql`delete from task_collaborators where task_id = ${task.id}`;
		for (const personId of input.collaboratorIds) await sql`insert into task_collaborators (task_id, user_id) values (${task.id}, ${personId}) on conflict do nothing`;
	}
	if (status !== task.status) {
		await taskEvent(sql, task.id, member.userId, "status", `${task.status} → ${status}`);
		await logActivity(sql, member.userId, "task.status", "task", task.id, `${task.title}: ${status}`, task.projectId);
	}
	const assignee = input.assigneeId !== void 0 ? input.assigneeId : task.assigneeId;
	if (input.assigneeId && input.assigneeId !== task.assigneeId && input.assigneeId !== member.userId) await notify(sql, input.assigneeId, "task", "Task assigned to you", task.title, `/tasks?task=${task.id}`);
	if (status === "completed" && task.status !== "completed") {
		const days = recurDays(recur);
		if (days && task.dueDate) await createTask(userId, {
			projectId: task.projectId,
			title: task.title,
			description: task.description,
			status: "todo",
			priority: task.priority,
			assigneeId: assignee || void 0,
			dueDate: addDays(task.dueDate, days),
			tags: task.tags,
			kind: task.kind,
			recur,
			githubRef: task.githubRef
		});
	}
	return getTask(userId, task.id);
}
async function bulkUpdateTasks(userId, input) {
	const updated = [];
	for (const id of input.ids.slice(0, 50)) {
		await updateTask(userId, {
			id,
			status: input.status,
			priority: input.priority,
			assigneeId: input.assigneeId
		});
		updated.push(id);
	}
	return { updated };
}
async function addComment(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	const detail = await getTask(userId, input.taskId);
	const body = input.body.trim().slice(0, 4e3);
	if (!body) throw new Error("Comment is empty.");
	await sql`insert into task_comments (id, task_id, user_id, body) values (${uid("cmt")}, ${input.taskId}, ${member.userId}, ${body})`;
	await taskEvent(sql, input.taskId, member.userId, "comment", body.slice(0, 140));
	const names = await sql`select user_id, name, notify_mentions from members where status = 'active'`;
	const mentionOf = new Map(names.map((row) => [str(row, "name").toLowerCase().replace(/\s+/g, ""), row]));
	const targets = /* @__PURE__ */ new Set();
	if (detail.task.creatorId !== member.userId) targets.add(detail.task.creatorId);
	for (const token of (await import("./pure-CVtbND6U.mjs").then((n) => n._).then((n) => n._)).parseMentions(body)) {
		const hit = mentionOf.get(token.replace(/\s+/g, ""));
		if (hit) targets.add(str(hit, "user_id"));
	}
	for (const target of targets) {
		if (target === member.userId) continue;
		await notify(sql, target, "comment", `${member.name} commented`, body.slice(0, 140), `/tasks?task=${input.taskId}`);
	}
	return getTask(userId, input.taskId);
}
async function setDependency(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	if (input.taskId === input.dependsOnId) throw new Error("A task cannot depend on itself.");
	const tasks = await queryTasks(sql, "t.id = $1 or t.id = $2", [input.taskId, input.dependsOnId]);
	if (tasks.length < 2) throw new Error("Both tasks must exist.");
	if (tasks[0].projectId !== tasks[1].projectId) throw new Error("Dependencies must stay inside one project.");
	await assertSeeProject(sql, member, tasks[0].projectId);
	if ((await sql`select 1 as ok from task_dependencies where task_id = ${input.dependsOnId} and depends_on_id = ${input.taskId} limit 1`)[0]) throw new Error("That dependency would create a cycle.");
	await sql`
    insert into task_dependencies (task_id, depends_on_id) values (${input.taskId}, ${input.dependsOnId})
    on conflict do nothing
  `;
	await taskEvent(sql, input.taskId, member.userId, "dependency", `Depends on ${tasks.find((task) => task.id === input.dependsOnId)?.title ?? "task"}`);
	return getTask(userId, input.taskId);
}
async function removeDependency(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertWrite(member);
	await sql`delete from task_dependencies where task_id = ${input.taskId} and depends_on_id = ${input.dependsOnId}`;
	return getTask(userId, input.taskId);
}
async function loadSamples(userId) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertAdmin(member);
	if ((await sql`select id from projects where is_sample = true limit 1`)[0]) throw new Error("Sample projects are already loaded. Remove them before loading again.");
	for (const [name, category, technologies, icon, description] of [
		[
			"PinFlix",
			"Streaming",
			"Android, ExoPlayer",
			"clapperboard",
			"Sample project for navigation only. Not an operational record."
		],
		[
			"LandBD / Smart Khatiyan",
			"GIS",
			"Web, Maps",
			"map",
			"Sample project for navigation only. Not an operational record."
		],
		[
			"Admin Pincode",
			"Internal",
			"Web",
			"shield",
			"Sample project for navigation only. Not an operational record."
		],
		[
			"PinStore",
			"Commerce",
			"Web",
			"store",
			"Sample project for navigation only. Not an operational record."
		],
		[
			"PinCMS",
			"Content",
			"Web",
			"layout",
			"Sample project for navigation only. Not an operational record."
		],
		[
			"Forex Trade Technology",
			"Finance",
			"Web, API",
			"chart",
			"Sample project for navigation only. Not an operational record."
		],
		[
			"School Management System",
			"Education",
			"Web",
			"graduation",
			"Sample project for navigation only. Not an operational record."
		]
	]) {
		const id = uid("prj");
		await sql`
      insert into projects (id, code, name, description, icon, color, owner_id, status, priority, category, technologies, is_sample)
      values (${id}, ${projectCode(name)}, ${name}, ${description}, ${icon}, ${"slate"}, ${member.userId}, ${"planning"}, ${"medium"}, ${category}, ${technologies}, true)
    `;
		const people = await sql`select user_id from members where status = 'active'`;
		for (const person of people) await sql`insert into project_members (project_id, user_id, member_role) values (${id}, ${str(person, "user_id")}, ${"member"}) on conflict do nothing`;
		await makeProjectChannel(sql, id, name, member.userId, true);
	}
	await logActivity(sql, member.userId, "sample.load", "workspace", "samples", "Loaded labeled sample projects");
	return listProjects(userId);
}
async function clearSamples(userId) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	assertAdmin(member);
	await sql`delete from projects where is_sample = true`;
	await sql`delete from channels where is_sample = true`;
	await logActivity(sql, member.userId, "sample.clear", "workspace", "samples", "Removed sample projects");
	return { ok: true };
}
//#endregion
export { addComment, bulkUpdateTasks, clearSamples, createFromTemplate, createProject, createTask, deleteMilestone, deleteTemplate, getProject, getTask, listMilestones, listProjects, listTasks, listTemplates, loadSamples, removeDependency, saveMilestone, saveTemplate, setDependency, setProjectMembers, updateProject, updateTask };
