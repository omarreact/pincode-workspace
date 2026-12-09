import { o as __toESM } from "./_runtime.mjs";
import { l as canWrite, s as canManageProjects } from "./_ssr/pure-CVtbND6U.mjs";
import { n as require_react } from "./_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "./_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "./_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "./_libs/tanstack__react-query.mjs";
import { n as toast } from "./_libs/sonner.mjs";
import { a as Route$11 } from "./_ssr/router-BhQHMSdq.mjs";
import { t as useUi } from "./_ssr/ui-store-jwEOnOP1.mjs";
import { _ as labelOf, a as PROJECT_STATUS_LABEL, b as shortStamp, h as errText, i as PROJECT_STATUSES, l as TASK_STATUS_LABEL, n as PRIORITIES, r as PRIORITY_LABEL, y as shortDate } from "./_ssr/format-bIM7_chS.mjs";
import { Dt as updateProject, I as loadDocs, J as loadTasks, V as loadProject, k as listMembers, n as boot, xt as setProjectMembers } from "./_ssr/fns-Bs_uODrB.mjs";
import { a as Field, c as Page$1, d as Textarea, i as Empty, l as Select, n as Button, o as Input, p as statusTone, r as Card, t as Badge } from "./_ssr/ui-DetE83IR.mjs";
import { a as TaskDrawer } from "./_ssr/work-D2IFlrr1.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-Be-WnPPj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TABS = [
	"overview",
	"tasks",
	"board",
	"files",
	"discussions",
	"documentation",
	"timeline",
	"members",
	"activity"
];
function ProjectDetail({ id, tab, taskId, onTab }) {
	const client = useQueryClient();
	const ui = useUi();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const detail = useQuery({
		queryKey: ["project", id],
		queryFn: () => loadProject({ data: { id } })
	});
	const tasks = useQuery({
		queryKey: ["tasks", id],
		queryFn: () => loadTasks({ data: { projectId: id } }),
		enabled: tab === "tasks" || tab === "board"
	});
	const docs = useQuery({
		queryKey: ["docs", id],
		queryFn: () => loadDocs({ data: { projectId: id } }),
		enabled: tab === "documentation"
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers(),
		enabled: tab === "members"
	});
	const role = session.data?.member?.role ?? "viewer";
	const project = detail.data?.project;
	const [editing, setEditing] = (0, import_react.useState)(false);
	if (detail.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-40 animate-pulse rounded-lg bg-surface-2" });
	if (detail.isError || !project) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Project unavailable",
		body: detail.error ? errText(detail.error) : "Not found."
	});
	async function save(event) {
		event.preventDefault();
		if (!project) return;
		const form = new FormData(event.currentTarget);
		try {
			await updateProject({ data: {
				id,
				name: String(form.get("name") ?? ""),
				description: String(form.get("description") ?? ""),
				status: String(form.get("status") ?? project.status),
				priority: String(form.get("priority") ?? project.priority),
				category: String(form.get("category") ?? ""),
				technologies: String(form.get("technologies") ?? ""),
				githubRepo: String(form.get("githubRepo") ?? ""),
				startDate: String(form.get("startDate") ?? "") || null,
				targetDate: String(form.get("targetDate") ?? "") || null
			} });
			toast.success("Project updated.");
			setEditing(false);
			await client.invalidateQueries({ queryKey: ["project", id] });
		} catch (error) {
			toast.error(errText(error));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page$1, {
		title: project.name,
		lede: `${project.code} · ${project.category || "Uncategorized"} · ${project.technologies || "No stack listed"}`,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [canWrite(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			onClick: () => ui.open("task", id),
			children: "Add task"
		}) : null, canManageProjects(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "outline",
			onClick: () => setEditing((value) => !value),
			children: editing ? "Close editor" : "Edit"
		}) : null] }),
		children: [
			project.isSample ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-md bg-warn-soft px-3 py-2 text-sm text-warn",
				children: "Sample project for navigation only. Not an operational record."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex gap-2 overflow-x-auto",
				children: TABS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: `h-11 shrink-0 rounded-full px-4 text-sm capitalize ${tab === item ? "pin-btn-primary font-semibold" : "bg-surface text-ink"}`,
					onClick: () => onTab(item),
					children: item
				}, item))
			}),
			editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "grid gap-3 md:grid-cols-2",
				onSubmit: save,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Name",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							name: "name",
							defaultValue: project.name,
							required: true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Category",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							name: "category",
							defaultValue: project.category
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Status",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							name: "status",
							defaultValue: project.status,
							children: PROJECT_STATUSES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: item,
								children: labelOf(PROJECT_STATUS_LABEL, item)
							}, item))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Priority",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							name: "priority",
							defaultValue: project.priority,
							children: PRIORITIES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: item,
								children: labelOf(PRIORITY_LABEL, item)
							}, item))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Start",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "date",
							name: "startDate",
							defaultValue: project.startDate ?? ""
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Target",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "date",
							name: "targetDate",
							defaultValue: project.targetDate ?? ""
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Technologies",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							name: "technologies",
							defaultValue: project.technologies
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "GitHub owner/name",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							name: "githubRepo",
							defaultValue: project.githubRepo
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "md:col-span-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Description",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								name: "description",
								defaultValue: project.description
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						children: "Save project"
					})
				]
			}) }) : null,
			tab === "overview" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 md:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Status"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							tone: statusTone(project.status),
							children: labelOf(PROJECT_STATUS_LABEL, project.status)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 text-xs text-muted",
							children: ["Health ", project.health]
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Progress"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-2xl font-semibold",
							children: [project.taskTotal ? Math.round(project.taskDone / project.taskTotal * 100) : 0, "%"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted",
							children: [
								project.taskDone,
								" of ",
								project.taskTotal,
								" tasks · ",
								project.overdue,
								" overdue"
							]
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Dates"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm",
							children: [
								shortDate(project.startDate),
								" → ",
								shortDate(project.targetDate)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-xs text-muted",
							children: ["Owner ", project.ownerName]
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						className: "md:col-span-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: project.description || "No description yet."
						}), project.githubRepo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 font-mono text-sm text-accent",
							children: project.githubRepo
						}) : null]
					})
				]
			}) : null,
			tab === "tasks" || tab === "board" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [(tasks.data ?? []).filter((task) => !task.parentId).map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/projects/$id",
					params: { id },
					search: {
						tab,
						task: task.id
					},
					className: "flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: task.title }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-muted",
						children: [
							labelOf(TASK_STATUS_LABEL, task.status),
							" · ",
							task.assigneeName || "Unassigned"
						]
					})]
				}, task.id)), (tasks.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "No tasks",
					body: "Add a task when work is ready to be tracked."
				}) : null]
			}) : null,
			tab === "files" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				className: "text-sm text-accent",
				to: "/files",
				search: { project: id },
				children: "Open project files"
			}) }) : null,
			tab === "discussions" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: detail.data?.channelId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				className: "text-sm text-accent",
				to: "/chat/$id",
				params: { id: detail.data.channelId },
				children: "Open project channel"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "No channel yet."
			}) }) : null,
			tab === "documentation" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [(docs.data ?? []).map((doc) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/knowledge/$id",
					params: { id: doc.id },
					className: "block rounded-md border border-line bg-surface px-3 py-2 text-sm",
					children: doc.title
				}, doc.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/knowledge",
					search: { project: id },
					className: "text-sm text-accent",
					children: "Write documentation"
				})]
			}) : null,
			tab === "timeline" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [(detail.data?.milestones ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: item.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						item.status,
						" · ",
						shortDate(item.dueDate)
					]
				})] }, item.id)), (detail.data?.milestones ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "No milestones",
					body: "Add milestones from the Milestones page."
				}) : null]
			}) : null,
			tab === "members" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MembersEditor, {
				projectId: id,
				current: (detail.data?.members ?? []).map((member) => member.userId),
				people: members.data ?? [],
				canEdit: canManageProjects(role),
				onSaved: () => client.invalidateQueries({ queryKey: ["project", id] })
			}) : null,
			tab === "activity" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: (detail.data?.activity ?? []).map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "border-t border-line py-2 text-sm first:border-0",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: item.actor || "Someone"
					}),
					" ",
					item.detail,
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted",
						children: shortStamp(item.createdAt)
					})
				]
			}, index)) }) : null,
			taskId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskDrawer, {
				id: taskId,
				onClose: () => onTab(tab)
			}) : null
		]
	});
}
function MembersEditor({ projectId, current, people, canEdit, onSaved }) {
	const [ids, setIds] = (0, import_react.useState)(current);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-2",
		children: people.filter((person) => person.status === "active").map((person) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
			className: "flex items-center gap-2 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "checkbox",
				disabled: !canEdit,
				checked: ids.includes(person.userId),
				onChange: (event) => setIds((list) => event.target.checked ? [...list, person.userId] : list.filter((id) => id !== person.userId))
			}), person.name]
		}, person.userId))
	}), canEdit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
		className: "mt-3",
		onClick: async () => {
			try {
				await setProjectMembers({ data: {
					projectId,
					userIds: ids
				} });
				toast.success("Members updated.");
				onSaved();
			} catch (error) {
				toast.error(errText(error));
			}
		},
		children: "Save members"
	}) : null] });
}
function Page() {
	const { id } = Route$11.useParams();
	const search = Route$11.useSearch();
	const navigate = Route$11.useNavigate();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectDetail, {
		id,
		tab: search.tab || "overview",
		taskId: search.task,
		onTab: (tab) => void navigate({ search: {
			tab,
			task: void 0
		} })
	});
}
//#endregion
export { Page as component };
