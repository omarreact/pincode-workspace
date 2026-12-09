import { o as __toESM } from "../_runtime.mjs";
import { l as canWrite } from "./pure-CVtbND6U.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as useUi } from "./ui-store-jwEOnOP1.mjs";
import { _ as labelOf, b as shortStamp, c as TASK_STATUSES, g as isOverdue, h as errText, l as TASK_STATUS_LABEL, n as PRIORITIES, r as PRIORITY_LABEL, v as minutesLabel, y as shortDate } from "./format-bIM7_chS.mjs";
import { Ct as stopTimer, H as loadProjects, J as loadTasks, Ot as updateTask, Q as logTime, St as startTimer, X as loadTime, _ as deleteMilestone, bt as setDependency, ht as saveMilestone, m as createTask, n as boot, q as loadTask, r as bulkUpdateTasks, st as removeDependency, t as addComment, y as deleteTime, z as loadMilestones } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, d as Textarea, f as priorityTone, i as Empty, l as Select, n as Button, o as Input, p as statusTone, r as Card, s as Modal, t as Badge } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/work-D2IFlrr1.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TasksPage({ search, onSearch }) {
	const ui = useUi();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const tasks = useQuery({
		queryKey: ["tasks", search],
		queryFn: () => loadTasks({ data: {
			projectId: search.project || void 0,
			status: search.status || void 0,
			priority: search.priority || void 0,
			kind: search.kind || void 0,
			q: search.q || void 0,
			mine: search.mine === "1"
		} })
	});
	const [selected, setSelected] = (0, import_react.useState)([]);
	const [bulkStatus, setBulkStatus] = (0, import_react.useState)("todo");
	const role = session.data?.member?.role ?? "viewer";
	const rows = (tasks.data ?? []).filter((task) => !task.parentId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: search.kind === "bug" ? "Bug tracker" : search.mine === "1" ? "My tasks" : "All tasks",
		lede: "Status changes are saved immediately and written to the task history.",
		actions: canWrite(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			onClick: () => ui.open("task", search.project),
			children: "New task"
		}) : null,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-2 md:grid-cols-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						placeholder: "Search title",
						value: search.q ?? "",
						onChange: (event) => onSearch({
							...search,
							q: event.target.value || void 0
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: search.project ?? "",
						onChange: (event) => onSearch({
							...search,
							project: event.target.value || void 0
						}),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All projects"
						}), (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: project.id,
							children: project.name
						}, project.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: search.status ?? "",
						onChange: (event) => onSearch({
							...search,
							status: event.target.value || void 0
						}),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Any status"
						}), TASK_STATUSES.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: status,
							children: labelOf(TASK_STATUS_LABEL, status)
						}, status))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: search.priority ?? "",
						onChange: (event) => onSearch({
							...search,
							priority: event.target.value || void 0
						}),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Any priority"
						}), PRIORITIES.map((priority) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: priority,
							children: labelOf(PRIORITY_LABEL, priority)
						}, priority))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: search.kind ?? "",
						onChange: (event) => onSearch({
							...search,
							kind: event.target.value || void 0
						}),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Tasks and bugs"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "task",
								children: "Tasks"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "bug",
								children: "Bugs"
							})
						]
					})
				]
			}) }),
			canWrite(role) && selected.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm",
						children: [selected.length, " selected"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
						className: "max-w-40",
						value: bulkStatus,
						onChange: (event) => setBulkStatus(event.target.value),
						children: TASK_STATUSES.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: status,
							children: labelOf(TASK_STATUS_LABEL, status)
						}, status))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: async () => {
							try {
								await bulkUpdateTasks({ data: {
									ids: selected,
									status: bulkStatus
								} });
								toast.success("Tasks updated.");
								setSelected([]);
								await tasks.refetch();
							} catch (error) {
								toast.error(errText(error));
							}
						},
						children: "Apply status"
					})
				]
			}) : null,
			rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
				title: "No tasks",
				body: "Create a task or change the filters."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto rounded-lg border border-line bg-surface",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[720px] text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "text-xs text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "p-3" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "p-3",
								children: "Task"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "p-3",
								children: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "p-3",
								children: "Priority"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "p-3",
								children: "Assignee"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "p-3",
								children: "Due"
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-t border-line",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "p-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: selected.includes(task.id),
									onChange: (event) => setSelected((list) => event.target.checked ? [...list, task.id] : list.filter((id) => id !== task.id)),
									"aria-label": `Select ${task.title}`
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "text-left font-medium",
									onClick: () => onSearch({
										...search,
										task: task.id
									}),
									children: task.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted",
									children: [
										task.projectCode,
										task.kind === "bug" ? " · bug" : "",
										task.subtaskTotal ? ` · ${task.subtaskDone}/${task.subtaskTotal} subtasks` : ""
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "p-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									tone: statusTone(task.status),
									children: labelOf(TASK_STATUS_LABEL, task.status)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "p-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									tone: priorityTone(task.priority),
									children: labelOf(PRIORITY_LABEL, task.priority)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "p-3",
								children: task.assigneeName || "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: `p-3 ${isOverdue(task.dueDate, task.status) ? "text-danger" : ""}`,
								children: shortDate(task.dueDate)
							})
						]
					}, task.id)) })]
				})
			}),
			search.task ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskDrawer, {
				id: search.task,
				onClose: () => onSearch({
					...search,
					task: void 0
				})
			}) : null
		]
	});
}
function BoardPage({ projectId, onProject }) {
	const client = useQueryClient();
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const tasks = useQuery({
		queryKey: [
			"tasks",
			"board",
			projectId ?? ""
		],
		queryFn: () => loadTasks({ data: { projectId } })
	});
	const [open, setOpen] = (0, import_react.useState)(null);
	const rows = (tasks.data ?? []).filter((task) => !task.parentId);
	async function move(id, status) {
		try {
			await updateTask({ data: {
				id,
				status
			} });
			await client.invalidateQueries({ queryKey: ["tasks"] });
		} catch (error) {
			toast.error(errText(error));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Kanban",
		lede: "Drag a card to another column. Refresh the page and it stays there.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
				className: "max-w-xs",
				value: projectId ?? "",
				onChange: (event) => onProject?.(event.target.value || void 0),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "",
					children: "All visible projects"
				}), (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: project.id,
					children: project.name
				}, project.id))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex gap-3 overflow-x-auto pb-2",
				children: TASK_STATUSES.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-64 shrink-0 rounded-lg bg-surface-2 p-2",
					onDragOver: (event) => event.preventDefault(),
					onDrop: (event) => {
						const id = event.dataTransfer.getData("text/plain");
						if (id) move(id, status);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "px-1 py-2 text-xs font-medium text-muted",
						children: labelOf(TASK_STATUS_LABEL, status)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: rows.filter((task) => task.status === status).map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							draggable: true,
							onDragStart: (event) => event.dataTransfer.setData("text/plain", task.id),
							onClick: () => setOpen(task.id),
							className: "block w-full rounded-md border border-line bg-surface p-3 text-left",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									children: task.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-xs text-muted",
									children: [
										task.projectCode,
										" · ",
										task.assigneeName || "Unassigned"
									]
								}),
								isOverdue(task.dueDate, task.status) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-xs text-danger",
									children: ["Overdue ", shortDate(task.dueDate)]
								}) : null
							]
						}, task.id))
					})]
				}, status))
			}),
			open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskDrawer, {
				id: open,
				onClose: () => setOpen(null)
			}) : null
		]
	});
}
function CalendarPage() {
	const tasks = useQuery({
		queryKey: ["tasks", "calendar"],
		queryFn: () => loadTasks({ data: {} })
	});
	const [cursor, setCursor] = (0, import_react.useState)(() => /* @__PURE__ */ new Date());
	const [open, setOpen] = (0, import_react.useState)(null);
	const year = cursor.getFullYear();
	const month = cursor.getMonth();
	const first = new Date(year, month, 1).getDay();
	const days = new Date(year, month + 1, 0).getDate();
	const cells = [...Array.from({ length: first }, () => 0), ...Array.from({ length: days }, (_, index) => index + 1)];
	const byDay = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const task of tasks.data ?? []) {
			if (!task.dueDate || task.parentId) continue;
			const key = task.dueDate.slice(0, 10);
			map.set(key, [...map.get(key) ?? [], task]);
		}
		return map;
	}, [tasks.data]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Calendar",
		lede: "Tasks with a due date.",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "outline",
			onClick: () => setCursor(new Date(year, month - 1, 1)),
			children: "Previous"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "outline",
			onClick: () => setCursor(new Date(year, month + 1, 1)),
			children: "Next"
		})] }),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium",
				children: cursor.toLocaleString(void 0, {
					month: "long",
					year: "numeric"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-7 gap-1 text-xs text-muted",
				children: [
					"Sun",
					"Mon",
					"Tue",
					"Wed",
					"Thu",
					"Fri",
					"Sat"
				].map((day) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-1",
					children: day
				}, day))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-7 gap-1",
				children: cells.map((day, index) => {
					const key = day ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
					const items = key ? byDay.get(key) ?? [] : [];
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-h-20 rounded-md border border-line bg-surface p-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: day || ""
						}), items.slice(0, 3).map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "mt-1 block w-full truncate rounded bg-accent-soft px-1 text-left text-xs text-accent",
							onClick: () => setOpen(task.id),
							children: task.title
						}, task.id))]
					}, index);
				})
			}),
			open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskDrawer, {
				id: open,
				onClose: () => setOpen(null)
			}) : null
		]
	});
}
function RoadmapPage() {
	const rows = (useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	}).data ?? []).filter((project) => project.status !== "archived");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Roadmap",
		lede: "Target windows from project start and due dates.",
		children: rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "No projects",
			body: "Roadmap bars appear after projects have dates."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-3",
			children: rows.map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/projects/$id",
				params: { id: project.id },
				className: "block rounded-lg border border-line bg-surface p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: project.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							tone: statusTone(project.status),
							children: labelOf(TASK_STATUS_LABEL, project.status) === project.status ? project.status.replaceAll("_", " ") : project.status.replaceAll("_", " ")
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-xs text-muted",
						children: [
							shortDate(project.startDate),
							" → ",
							shortDate(project.targetDate),
							" · ",
							project.taskDone,
							"/",
							project.taskTotal,
							" tasks"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 h-2 rounded-full bg-surface-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-2 rounded-full bg-accent",
							style: { width: `${project.taskTotal ? Math.round(project.taskDone / project.taskTotal * 100) : 8}%` }
						})
					})
				]
			}, project.id))
		})
	});
}
function MilestonesPage() {
	const client = useQueryClient();
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const milestones = useQuery({
		queryKey: ["milestones"],
		queryFn: () => loadMilestones({ data: {} })
	});
	const [projectId, setProjectId] = (0, import_react.useState)("");
	const [title, setTitle] = (0, import_react.useState)("");
	const [dueDate, setDueDate] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Milestones",
		lede: "Checkpoints inside projects you can access.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "grid gap-3 md:grid-cols-4",
			onSubmit: async (event) => {
				event.preventDefault();
				try {
					await saveMilestone({ data: {
						projectId,
						title,
						dueDate: dueDate || void 0
					} });
					setTitle("");
					toast.success("Milestone saved.");
					await client.invalidateQueries({ queryKey: ["milestones"] });
				} catch (error) {
					toast.error(errText(error));
				}
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
					value: projectId,
					onChange: (event) => setProjectId(event.target.value),
					required: true,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "",
						children: "Project"
					}), (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: project.id,
						children: project.name
					}, project.id))]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: title,
					onChange: (event) => setTitle(event.target.value),
					placeholder: "Milestone",
					required: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					type: "date",
					value: dueDate,
					onChange: (event) => setDueDate(event.target.value)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					children: "Add"
				})
			]
		}) }), (milestones.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "No milestones",
			body: "Add the first checkpoint for a project."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: (milestones.data ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: item.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						item.projectName,
						" · ",
						item.status,
						" · ",
						shortDate(item.dueDate)
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					onClick: async () => {
						await deleteMilestone({ data: { id: item.id } });
						await client.invalidateQueries({ queryKey: ["milestones"] });
					},
					children: "Remove"
				})]
			}, item.id))
		})]
	});
}
function TimePage() {
	const client = useQueryClient();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const entries = useQuery({
		queryKey: ["time"],
		queryFn: () => loadTime({ data: {} })
	});
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const tasks = useQuery({
		queryKey: ["tasks", "time"],
		queryFn: () => loadTasks({ data: { mine: true } })
	});
	const [note, setNote] = (0, import_react.useState)("");
	const [projectId, setProjectId] = (0, import_react.useState)("");
	const [taskId, setTaskId] = (0, import_react.useState)("");
	const [minutes, setMinutes] = (0, import_react.useState)(30);
	const running = session.data?.running;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Time tracking",
		lede: "A timer and manual logs. Nothing is recorded unless you start it.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-3 md:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-semibold",
				children: running ? "Timer running" : "Start timer"
			}), running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "mt-3",
				onClick: async () => {
					await stopTimer();
					await client.invalidateQueries();
				},
				children: "Stop"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 space-y-2",
				onSubmit: async (event) => {
					event.preventDefault();
					try {
						await startTimer({ data: {
							note,
							projectId: projectId || void 0,
							taskId: taskId || void 0
						} });
						toast.success("Timer started.");
						await client.invalidateQueries();
					} catch (error) {
						toast.error(errText(error));
					}
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: projectId,
						onChange: (event) => setProjectId(event.target.value),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "No project"
						}), (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: project.id,
							children: project.name
						}, project.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: taskId,
						onChange: (event) => setTaskId(event.target.value),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "No task"
						}), (tasks.data ?? []).map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: task.id,
							children: task.title
						}, task.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: note,
						onChange: (event) => setNote(event.target.value),
						placeholder: "What are you working on?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						children: "Start"
					})
				]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-semibold",
				children: "Manual log"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 space-y-2",
				onSubmit: async (event) => {
					event.preventDefault();
					try {
						await logTime({ data: {
							minutes,
							note,
							projectId: projectId || void 0,
							taskId: taskId || void 0
						} });
						toast.success("Time logged.");
						await client.invalidateQueries({ queryKey: ["time"] });
					} catch (error) {
						toast.error(errText(error));
					}
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Minutes",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						type: "number",
						min: 1,
						value: minutes,
						onChange: (event) => setMinutes(Number(event.target.value))
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					children: "Save log"
				})]
			})] })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: (entries.data ?? []).map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: entry.taskTitle || entry.projectName || entry.note || "Work log"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						shortStamp(entry.startedAt),
						" · ",
						entry.running ? "running" : minutesLabel(entry.minutes)
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					onClick: async () => {
						await deleteTime({ data: { id: entry.id } });
						await client.invalidateQueries({ queryKey: ["time"] });
					},
					children: "Delete"
				})]
			}, entry.id))
		})]
	});
}
function TaskDrawer({ id, onClose }) {
	const client = useQueryClient();
	const task = useQuery({
		queryKey: ["task", id],
		queryFn: () => loadTask({ data: { id } })
	});
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const [comment, setComment] = (0, import_react.useState)("");
	const [subtask, setSubtask] = (0, import_react.useState)("");
	const [dependsOn, setDependsOn] = (0, import_react.useState)("");
	const detail = task.data;
	const siblings = useQuery({
		queryKey: ["tasks", detail?.task.projectId ?? ""],
		queryFn: () => loadTasks({ data: { projectId: detail?.task.projectId } }),
		enabled: Boolean(detail?.task.projectId)
	});
	async function patch(input) {
		try {
			await updateTask({ data: input });
			await client.invalidateQueries();
		} catch (error) {
			toast.error(errText(error));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open: true,
		title: detail?.task.title ?? "Task",
		onClose,
		wide: true,
		children: !detail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 md:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Title",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								defaultValue: detail.task.title,
								onBlur: (event) => void patch({
									id,
									title: event.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Status",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: detail.task.status,
								onChange: (event) => void patch({
									id,
									status: event.target.value
								}),
								children: TASK_STATUSES.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: status,
									children: labelOf(TASK_STATUS_LABEL, status)
								}, status))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Priority",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: detail.task.priority,
								onChange: (event) => void patch({
									id,
									priority: event.target.value
								}),
								children: PRIORITIES.map((priority) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: priority,
									children: labelOf(PRIORITY_LABEL, priority)
								}, priority))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Due",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "date",
								defaultValue: detail.task.dueDate ?? "",
								onBlur: (event) => void patch({
									id,
									dueDate: event.target.value || null
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Estimate minutes",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "number",
								defaultValue: detail.task.estimateMinutes,
								onBlur: (event) => void patch({
									id,
									estimateMinutes: Number(event.target.value)
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Tags",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								defaultValue: detail.task.tags,
								onBlur: (event) => void patch({
									id,
									tags: event.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Repeat",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								value: detail.task.recur,
								onChange: (event) => void patch({
									id,
									recur: event.target.value
								}),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "None"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "daily",
										children: "Daily"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "weekly",
										children: "Weekly"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "monthly",
										children: "Monthly"
									})
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "GitHub ref",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								defaultValue: detail.task.githubRef,
								placeholder: "issue or PR URL",
								onBlur: (event) => void patch({
									id,
									githubRef: event.target.value
								})
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Description",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						defaultValue: detail.task.description,
						onBlur: (event) => void patch({
							id,
							description: event.target.value
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold",
						children: "Subtasks"
					}),
					detail.subtasks.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-1 flex items-center gap-2 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: item.status === "completed",
							onChange: (event) => void patch({
								id: item.id,
								status: event.target.checked ? "completed" : "todo"
							})
						}), item.title]
					}, item.id)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-2 flex gap-2",
						onSubmit: async (event) => {
							event.preventDefault();
							await createTask({ data: {
								projectId: detail.task.projectId,
								parentId: id,
								title: subtask,
								status: "todo"
							} });
							setSubtask("");
							await client.invalidateQueries();
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: subtask,
							onChange: (event) => setSubtask(event.target.value),
							placeholder: "Add subtask"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "outline",
							children: "Add"
						})]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold",
						children: "Dependencies"
					}),
					detail.dependencies.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-1 flex items-center justify-between text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							item.title,
							" · ",
							item.status
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "text-xs text-danger",
							onClick: async () => {
								await removeDependency({ data: {
									taskId: id,
									dependsOnId: item.id
								} });
								await client.invalidateQueries();
							},
							children: "Remove"
						})]
					}, item.id)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-2 flex gap-2",
						onSubmit: async (event) => {
							event.preventDefault();
							try {
								await setDependency({ data: {
									taskId: id,
									dependsOnId: dependsOn
								} });
								await client.invalidateQueries();
							} catch (error) {
								toast.error(errText(error));
							}
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: dependsOn,
							onChange: (event) => setDependsOn(event.target.value),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Depends on…"
							}), (siblings.data ?? []).filter((item) => item.id !== id).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: item.id,
								children: item.title
							}, item.id))]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "outline",
							children: "Link"
						})]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold",
						children: "Comments"
					}),
					detail.comments.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium",
								children: item.author
							}),
							" ",
							item.body
						]
					}, item.id)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-2 flex gap-2",
						onSubmit: async (event) => {
							event.preventDefault();
							await addComment({ data: {
								taskId: id,
								body: comment
							} });
							setComment("");
							await client.invalidateQueries({ queryKey: ["task", id] });
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: comment,
							onChange: (event) => setComment(event.target.value),
							placeholder: "Comment. Use @Name to mention."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "outline",
							children: "Send"
						})]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-sm font-semibold",
					children: "History"
				}), detail.activity.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						shortStamp(item.createdAt),
						" · ",
						item.actor,
						" ",
						item.action,
						" ",
						item.detail
					]
				}, item.id))] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						"Project ",
						projects.data?.find((project) => project.id === detail.task.projectId)?.name,
						". ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/projects/$id",
							params: { id: detail.task.projectId },
							className: "text-accent",
							children: "Open project"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					onClick: () => void startTimer({ data: {
						taskId: id,
						projectId: detail.task.projectId
					} }).then(() => client.invalidateQueries({ queryKey: ["boot"] })),
					children: "Track time on this task"
				})
			]
		})
	});
}
//#endregion
export { TaskDrawer as a, RoadmapPage as i, CalendarPage as n, TasksPage as o, MilestonesPage as r, TimePage as s, BoardPage as t };
