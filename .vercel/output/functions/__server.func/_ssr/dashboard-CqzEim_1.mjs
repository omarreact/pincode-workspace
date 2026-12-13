import { n as classifyLoadError } from "./db-DvjccJjn.mjs";
import { f as require_jsx_runtime } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { h as Route$39 } from "./router-B6T6t5_3.mjs";
import { d as isAdmin } from "./pure-CVtbND6U.mjs";
import { c as Page$1, l as Select, m as statusTone, n as Button, r as Card, t as Badge } from "./ui-BVP0V5YP.mjs";
import { _ as labelOf, b as shortStamp, g as isOverdue, h as errText, l as TASK_STATUS_LABEL, s as ROLE_LABEL, u as bytes, y as shortDate } from "./format-bIM7_chS.mjs";
import { N as listMembers, q as loadProjects, z as loadDashboard } from "./fns-B5jrXEDL.mjs";
import { r as hrefOf, t as NAV } from "./shell-C0M8d2Tn.mjs";
import { a as ResponsiveContainer, i as Bar, n as YAxis, o as Tooltip, r as XAxis, t as BarChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/dashboard-CqzEim_1.js
var import_jsx_runtime = require_jsx_runtime();
function Dashboard({ search, onSearch }) {
	const mine = search.scope === "mine";
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers()
	});
	const data = useQuery({
		queryKey: ["dashboard", search],
		queryFn: () => loadDashboard({ data: {
			projectId: search.project || void 0,
			memberId: mine ? void 0 : search.member || void 0,
			status: search.status || void 0,
			from: search.from || void 0,
			to: search.to || void 0
		} })
	});
	const me = useQuery({
		queryKey: ["boot"],
		queryFn: async () => (await import("./fns-B5jrXEDL.mjs").then((n) => n.C).then((n) => n.C)).boot()
	});
	const memberId = mine ? me.data?.member?.userId : search.member;
	const dash = data.data;
	const visibleProjects = dash?.projects ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page$1, {
		title: mine ? "My dashboard" : "Overview",
		lede: mine ? "Work assigned to you, from the live project records." : "Counts and lists come from the workspace database. Empty means nothing has been recorded yet.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 md:grid-cols-3 xl:grid-cols-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Filter, {
						label: "Project",
						value: search.project ?? "",
						onChange: (project) => onSearch({
							...search,
							project: project || void 0
						}),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All projects"
						}), (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: project.id,
							children: project.name
						}, project.id))]
					}),
					!mine ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Filter, {
						label: "Member",
						value: search.member ?? "",
						onChange: (member) => onSearch({
							...search,
							member: member || void 0
						}),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Everyone"
						}), (members.data ?? []).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: member.userId,
							children: member.name
						}, member.userId))]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Filter, {
						label: "Task status",
						value: search.status ?? "",
						onChange: (status) => onSearch({
							...search,
							status: status || void 0
						}),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Any status"
						}), Object.entries(TASK_STATUS_LABEL).map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value,
							children: label
						}, value))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-xs text-muted",
						children: ["Due from", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "mt-1 h-11 w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink",
							type: "date",
							value: search.from ?? "",
							onChange: (event) => onSearch({
								...search,
								from: event.target.value || void 0
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-xs text-muted",
						children: ["Due to", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "mt-1 h-11 w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink",
							type: "date",
							value: search.to ?? "",
							onChange: (event) => onSearch({
								...search,
								to: event.target.value || void 0
							})
						})]
					})
				]
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Launchpad, { admin: Boolean(me.data?.member && isAdmin(me.data.member.role)) }),
			data.isPending && !dash ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-lg border border-line bg-surface px-4 py-8 text-sm text-muted",
				children: "Loading overview…"
			}) : data.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold",
					children: classifyLoadError(errText(data.error)) === "unauthorized" ? "Sign-in required" : classifyLoadError(errText(data.error)) === "database" ? "Database unavailable" : "Overview could not load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: errText(data.error)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "mt-3",
					onClick: () => void data.refetch(),
					children: "Retry"
				})
			] }) : dash ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Projects",
							value: dash.stats.totalProjects,
							hint: `${dash.stats.activeProjects} active · ${dash.stats.completedProjects} completed`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Tasks",
							value: dash.stats.totalTasks,
							hint: `${dash.stats.inProgress} in progress`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "Overdue",
							value: dash.stats.overdue,
							hint: `${dash.stats.completedWeek} completed this week`,
							warn: dash.stats.overdue > 0
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							label: "People in view",
							value: dash.stats.members,
							hint: memberId ? "Filtered" : "Active members you can see"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 xl:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mb-3 text-sm font-semibold",
						children: "Tasks by status"
					}), dash.tasksByStatus.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-56",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: dash.tasksByStatus.map((row) => ({
									name: labelOf(TASK_STATUS_LABEL, row.status),
									count: row.count
								})),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "name",
										tick: {
											fill: "var(--color-muted)",
											fontSize: 11
										},
										interval: 0,
										angle: -25,
										height: 60,
										textAnchor: "end"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										allowDecimals: false,
										tick: {
											fill: "var(--color-muted)",
											fontSize: 11
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "count",
										fill: "var(--color-accent)",
										radius: 4
									})
								]
							})
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "No tasks match these filters."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mb-3 text-sm font-semibold",
						children: "Project health"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: visibleProjects.length ? visibleProjects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/projects/$id",
							params: { id: project.id },
							className: "flex items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-surface-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-sm font-medium",
								children: project.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-muted",
								children: [
									project.code,
									" · ",
									project.taskDone,
									"/",
									project.taskTotal,
									" done"
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								tone: statusTone(project.health),
								children: project.health
							})]
						}, project.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No projects yet. Create one to start tracking work."
						})
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 lg:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskList, {
							title: "My assigned tasks",
							rows: mine ? dash.upcoming.filter((task) => task.assigneeId === me.data?.member?.userId).concat(dash.mine).filter((task, index, list) => list.findIndex((item) => item.id === task.id) === index).slice(0, 8) : dash.mine
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskList, {
							title: "Upcoming deadlines",
							rows: dash.upcoming
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskList, {
							title: "Overdue",
							rows: dash.overdue,
							overdue: true
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PeopleOverview, {
							rows: dash.workload,
							members: members.data ?? []
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mb-3 text-sm font-semibold",
							children: "Team workload"
						}), dash.workload.length ? dash.workload.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-1 flex justify-between text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-muted",
									children: [row.open, " open"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-1.5 rounded-full bg-surface-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-1.5 rounded-full bg-accent",
									style: { width: `${Math.min(100, row.open * 12)}%` }
								})
							})]
						}, row.userId)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No open assignments."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mb-3 text-sm font-semibold",
							children: "Recent files"
						}), dash.recentFiles.length ? dash.recentFiles.map((file) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/files/$id",
							params: { id: file.id },
							className: "flex items-center justify-between py-1 text-sm hover:text-accent",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: file.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted",
								children: bytes(file.sizeBytes)
							})]
						}, file.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No files uploaded."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mb-3 text-sm font-semibold",
							children: "Recent discussions"
						}), dash.recentMessages.length ? dash.recentMessages.map((message) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/chat/$id",
							params: { id: message.channelId },
							className: "block py-1 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium",
									children: ["#", message.channel]
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-muted",
									children: [
										message.author,
										": ",
										message.body
									]
								})
							]
						}, message.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "Channels are quiet."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mb-3 text-sm font-semibold",
							children: "GitHub activity"
						}), dash.github.length ? dash.github.map((event) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "py-1 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: event.event
								}),
								" ",
								event.repo,
								" · ",
								event.summary
							]
						}, event.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No GitHub events stored. Connect a token under Integrations when you want repository activity."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mb-3 text-sm font-semibold",
							children: "Activity"
						}), dash.activity.length ? dash.activity.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "py-1 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: item.actor
								}),
								" ",
								item.detail,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-muted",
									children: shortStamp(item.createdAt)
								})
							]
						}, item.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No activity recorded."
						})] })
					]
				})
			] }) : null
		]
	});
}
function Filter({ label, value, onChange, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "text-xs text-muted",
		children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
			className: "mt-1",
			value,
			onChange: (event) => onChange(event.target.value),
			children
		})]
	});
}
function Launchpad({ admin }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Workspace launchpad",
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-sm font-semibold",
			children: "Everything in your workspace"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-4",
			children: NAV.map((group) => {
				const items = group.items.filter((item) => !item.admin || admin);
				if (!items.length) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "p-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "border-b border-line px-4 py-2.5 text-xs font-semibold tracking-wide text-accent uppercase",
						children: group.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "p-1.5",
						children: items.map((item) => {
							const Icon = item.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.to,
								search: item.search,
								className: "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-ink/90 transition-colors hover:bg-surface-2 hover:text-ink",
								"data-href": hrefOf(item.to, item.search),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 shrink-0 text-muted" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: item.label
								})]
							}) }, item.to + item.label);
						})
					})]
				}, group.label);
			})
		})]
	});
}
function PeopleOverview({ rows, members }) {
	const open = new Map(rows.map((r) => [r.userId, r.open]));
	const active = members.filter((m) => m.status === "active");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "p-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "border-b border-line px-4 py-3 text-sm font-semibold",
			children: "Team overview"
		}), active.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "p-4 text-sm text-muted",
			children: "No active members yet."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "divide-y divide-line",
			children: active.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex items-center justify-between gap-3 px-4 py-2.5 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate font-medium",
						children: m.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate text-xs text-muted",
						children: m.jobTitle || "—"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex shrink-0 items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						tone: "neutral",
						children: labelOf(ROLE_LABEL, m.role)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "w-14 text-right text-xs text-muted",
						children: [open.get(m.userId) ?? 0, " open"]
					})]
				})]
			}, m.userId))
		})]
	});
}
function Stat({ label, value, hint, warn = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted",
			children: label
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: `mt-1 text-2xl font-semibold ${warn ? "text-danger" : ""}`,
			children: value
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted",
			children: hint
		})
	] });
}
function TaskList({ title, rows, overdue = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
		className: "mb-3 text-sm font-semibold",
		children: title
	}), rows.length ? rows.map((task) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/tasks",
		search: { task: task.id },
		className: "flex items-center justify-between gap-2 border-t border-line py-2 text-sm first:border-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "block font-medium",
			children: task.title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs text-muted",
			children: [
				task.projectCode,
				" · ",
				labelOf(TASK_STATUS_LABEL, task.status)
			]
		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: overdue || isOverdue(task.dueDate, task.status) ? "text-xs text-danger" : "text-xs text-muted",
			children: shortDate(task.dueDate)
		})]
	}, task.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-muted",
		children: "Nothing here."
	})] });
}
function Page() {
	const search = Route$39.useSearch();
	const navigate = Route$39.useNavigate();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dashboard, {
		search,
		onSearch: (next) => void navigate({ search: next })
	});
}
//#endregion
export { Page as component };
