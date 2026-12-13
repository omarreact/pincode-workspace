import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { T as useRouter, b as Link, g as Outlet, p as useRouterState } from "../_libs/@tanstack/react-router+[...].mjs";
import { $ as FileText, A as Moon, Dt as Activity, J as HeartPulse, M as MessageSquare, N as Menu, O as PanelLeftClose, Q as Flag, S as Search, St as Archive, T as Plus, U as LayoutDashboard, X as FolderOpen, Y as Github, Z as FolderKanban, _ as SquareCheckBig, at as Columns3, b as Settings, bt as Bell, ct as CircleDot, g as Star, gt as Bug, ht as Calendar, it as Copy, k as NotebookPen, l as Trash2, n as Wifi, p as Sun, pt as ChartNoAxesGantt, r as Users, t as X, u as Timer, v as Shield, vt as BookOpen, z as List } from "../_libs/lucide-react.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { v as BrandLockup } from "./router-B6T6t5_3.mjs";
import { d as isAdmin, l as canWrite, s as canManageProjects } from "./pure-CVtbND6U.mjs";
import { a as Field, d as Textarea, l as Select, n as Button, o as Input, s as Modal, t as Badge, u as SkeletonPage } from "./ui-BVP0V5YP.mjs";
import { c as TASK_STATUSES, h as errText, i as PROJECT_STATUSES, n as PRIORITIES, s as ROLE_LABEL, v as minutesLabel } from "./format-bIM7_chS.mjs";
import { N as listMembers, f as createProject, jt as stopTimer, m as createTask, n as boot, q as loadProjects, w as getMyAvatar } from "./fns-B5jrXEDL.mjs";
import { t as useUi } from "./ui-store-jwEOnOP1.mjs";
import { n as UserButton } from "./gates-BRxiPuKS.mjs";
import { n as AvatarFallback, r as AvatarImage, t as Avatar } from "./avatar-DdstcbhQ.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shell-C0M8d2Tn.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var NAV = [
	{
		label: "Workspace",
		items: [
			{
				to: "/dashboard",
				label: "Overview",
				icon: LayoutDashboard
			},
			{
				to: "/dashboard",
				label: "My Dashboard",
				icon: Users,
				search: { scope: "mine" }
			},
			{
				to: "/notifications",
				label: "Notifications",
				icon: Bell
			},
			{
				to: "/activity",
				label: "Activity Feed",
				icon: Activity
			},
			{
				to: "/reports",
				label: "Reports",
				icon: ChartNoAxesGantt
			}
		]
	},
	{
		label: "Projects",
		items: [
			{
				to: "/projects",
				label: "All Projects",
				icon: FolderKanban
			},
			{
				to: "/projects",
				label: "Active",
				icon: CircleDot,
				search: { status: "active" }
			},
			{
				to: "/projects",
				label: "Archived",
				icon: Archive,
				search: { status: "archived" }
			},
			{
				to: "/projects",
				label: "Templates",
				icon: Copy,
				search: { view: "templates" }
			},
			{
				to: "/milestones",
				label: "Milestones",
				icon: Flag
			}
		]
	},
	{
		label: "Work",
		items: [
			{
				to: "/tasks",
				label: "My Tasks",
				icon: SquareCheckBig,
				search: { mine: "1" }
			},
			{
				to: "/tasks",
				label: "All Tasks",
				icon: List
			},
			{
				to: "/board",
				label: "Kanban",
				icon: Columns3
			},
			{
				to: "/calendar",
				label: "Calendar",
				icon: Calendar
			},
			{
				to: "/roadmap",
				label: "Roadmap",
				icon: ChartNoAxesGantt
			},
			{
				to: "/tasks",
				label: "Bug Tracker",
				icon: Bug,
				search: { kind: "bug" }
			},
			{
				to: "/time",
				label: "Time Tracking",
				icon: Timer
			}
		]
	},
	{
		label: "Communication",
		items: [
			{
				to: "/chat",
				label: "Team Chat",
				icon: MessageSquare
			},
			{
				to: "/chat",
				label: "Project Channels",
				icon: FolderOpen,
				search: { scope: "project" }
			},
			{
				to: "/chat",
				label: "Direct Messages",
				icon: Users,
				search: { scope: "dm" }
			},
			{
				to: "/chat",
				label: "Announcements",
				icon: Bell,
				search: { scope: "announcements" }
			},
			{
				to: "/knowledge",
				label: "Meeting Notes",
				icon: FileText,
				search: { category: "meeting" }
			}
		]
	},
	{
		label: "Files",
		items: [
			{
				to: "/files",
				label: "File Manager",
				icon: FolderOpen
			},
			{
				to: "/nearby",
				label: "Nearby Share",
				icon: Wifi
			},
			{
				to: "/files",
				label: "Shared With Me",
				icon: Users,
				search: { view: "shared" }
			},
			{
				to: "/files",
				label: "Recent",
				icon: Activity,
				search: { view: "recent" }
			},
			{
				to: "/files",
				label: "Starred",
				icon: Star,
				search: { view: "starred" }
			},
			{
				to: "/files",
				label: "Trash",
				icon: Trash2,
				search: { view: "trash" }
			},
			{
				to: "/files",
				label: "File Activity",
				icon: Activity,
				search: { view: "activity" }
			}
		]
	},
	{
		label: "Knowledge",
		items: [
			{
				to: "/notepad",
				label: "Notepad",
				icon: NotebookPen
			},
			{
				to: "/knowledge",
				label: "Documentation",
				icon: FileText,
				search: { category: "documentation" }
			},
			{
				to: "/knowledge",
				label: "Technical Notes",
				icon: FileText,
				search: { category: "technical" }
			},
			{
				to: "/knowledge",
				label: "SOPs",
				icon: FileText,
				search: { category: "sop" }
			},
			{
				to: "/knowledge",
				label: "Decisions",
				icon: FileText,
				search: { category: "decision" }
			}
		]
	},
	{
		label: "Development",
		items: [{
			to: "/github",
			label: "GitHub",
			icon: Github
		}]
	},
	{
		label: "Team",
		items: [
			{
				to: "/team",
				label: "Members",
				icon: Users
			},
			{
				to: "/team",
				label: "Departments",
				icon: Users,
				search: { tab: "departments" }
			},
			{
				to: "/admin/roles",
				label: "Roles & Permissions",
				icon: Shield,
				admin: true
			},
			{
				to: "/team",
				label: "Workload",
				icon: Activity,
				search: { tab: "workload" }
			}
		]
	},
	{
		label: "Help",
		items: [{
			to: "/help",
			label: "Help & Guide",
			icon: BookOpen
		}]
	},
	{
		label: "Administration",
		items: [
			{
				to: "/admin",
				label: "General Settings",
				icon: Settings,
				admin: true
			},
			{
				to: "/admin/users",
				label: "User Management",
				icon: Users,
				admin: true
			},
			{
				to: "/admin/storage",
				label: "Storage",
				icon: FolderOpen,
				admin: true
			},
			{
				to: "/admin/backups",
				label: "Backups",
				icon: Archive,
				admin: true
			},
			{
				to: "/admin/security",
				label: "Security & Audit",
				icon: Shield,
				admin: true
			},
			{
				to: "/admin/health",
				label: "Server Health",
				icon: HeartPulse,
				admin: true
			},
			{
				to: "/github",
				label: "Integrations",
				icon: Github,
				admin: true
			}
		]
	}
];
var SEARCH_KEYS = [
	"scope",
	"status",
	"view",
	"kind",
	"mine",
	"category",
	"tab"
];
function pickSearch(search) {
	const picked = {};
	for (const key of SEARCH_KEYS) if (typeof search[key] === "string" && search[key]) picked[key] = search[key];
	return picked;
}
function hrefOf(path, search) {
	const query = new URLSearchParams(search ?? {}).toString();
	return query ? `${path}?${query}` : path;
}
function WorkspaceFrame() {
	const queryClient = useQueryClient();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot(),
		refetchInterval: 2e4
	});
	const avatar = useQuery({
		queryKey: ["avatar"],
		queryFn: () => getMyAvatar(),
		staleTime: 3e5
	});
	const ui = useUi();
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const search = useRouterState({ select: (state) => state.location.search });
	const data = session.data;
	(0, import_react.useEffect)(() => {
		function onKey(event) {
			const target = event.target;
			const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				document.getElementById("header-search")?.focus();
			} else if (!typing && event.key === "c") ui.open("task");
			else if (!typing && event.key === "p" && data?.member && canManageProjects(data.member.role)) ui.open("project");
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [ui, data?.member]);
	if (session.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkeletonPage, {});
	if (session.isError || !data?.member) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen place-items-center bg-bg p-6 text-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold",
				children: "Workspace could not load"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: session.error ? errText(session.error) : "Your account is not active."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "mt-4",
				onClick: () => void session.refetch(),
				children: "Try again"
			})
		] })
	});
	if (data.member.status !== "active") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-screen place-items-center bg-bg px-6 text-center text-ink",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl font-semibold",
					children: "Waiting for approval"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm text-muted",
					children: [
						data.member.name,
						", your account is ",
						data.member.status,
						". An administrator needs to activate it before you can see projects."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 flex justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserButton, {})
				})
			]
		})
	});
	const here = hrefOf(pathname, pickSearch(search));
	const admin = isAdmin(data.member.role);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-bg text-ink",
		children: [
			ui.navOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "fixed inset-0 z-30 bg-ink/40 md:hidden",
				"aria-label": "Close menu",
				onClick: () => ui.setNavOpen(false)
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: `pin-sidebar fixed inset-y-0 left-0 z-40 flex w-64 flex-col transition-transform md:translate-x-0 ${ui.navOpen ? "translate-x-0" : "-translate-x-full"} ${ui.navCollapsed ? "md:w-0 md:overflow-hidden md:border-0" : ""}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 px-4 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/dashboard",
							className: "min-w-0",
							onClick: () => ui.setNavOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLockup, { detail: data.workspaceName && data.workspaceName !== "PINCODE IT" ? data.workspaceName : "Coding Made Simple." })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "rounded-full p-2 text-muted md:hidden",
							onClick: () => ui.setNavOpen(false),
							"aria-label": "Close navigation",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "flex-1 space-y-4 overflow-y-auto px-3 pb-4",
						children: NAV.map((group) => {
							const items = group.items.filter((item) => !item.admin || admin);
							if (!items.length) return null;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "px-3 pb-1 text-xs font-semibold tracking-brand text-accent uppercase",
								children: group.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-0.5",
								children: items.map((item) => {
									const target = hrefOf(item.to, item.search);
									const active = here === target || !item.search && pathname.startsWith(`${item.to}/`) && !items.some((other) => hrefOf(other.to, other.search) === here);
									const Icon = item.icon;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: item.to,
										search: item.search,
										onClick: () => ui.setNavOpen(false),
										"aria-current": active ? "page" : void 0,
										className: `flex min-h-11 items-center gap-2 rounded-full px-3 text-sm ${active ? "bg-accent-soft font-semibold text-accent-ink" : "text-ink hover:bg-surface-2"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 shrink-0" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: item.label
											}),
											item.to === "/notifications" && data.unread > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
												tone: "accent",
												children: data.unread
											}) : null
										]
									}, target + item.label);
								})
							})] }, group.label);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/profile",
						onClick: () => ui.setNavOpen(false),
						className: "flex items-center gap-3 border-t border-line px-4 py-3 transition-colors hover:bg-surface-2",
						"aria-label": "Open my profile",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Avatar, {
							className: "size-9",
							children: [avatar.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage, {
								src: avatar.data,
								alt: ""
							}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback, {
								className: "text-sm",
								children: data.member.name.trim().charAt(0).toUpperCase() || "?"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate text-sm font-semibold",
								children: data.member.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate text-xs text-muted",
								children: ROLE_LABEL[data.member.role] ?? data.member.role
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: ui.navCollapsed ? "md:pl-0" : "md:pl-64",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "pin-header sticky top-0 z-20 flex h-14 items-center gap-2 px-3 md:px-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "rounded-full p-2 hover:bg-surface-2 md:hidden",
							onClick: () => ui.setNavOpen(true),
							"aria-label": "Open navigation",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "hidden rounded-full p-2 hover:bg-surface-2 md:inline-flex",
							onClick: () => ui.toggleNavCollapsed(),
							"aria-label": "Collapse navigation",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelLeftClose, { className: "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeaderSearch, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimerChip, {
							running: data.running,
							onStop: async () => {
								await stopTimer();
								await queryClient.invalidateQueries({ queryKey: ["boot"] });
							}
						}),
						canWrite(data.member.role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "hidden h-9 sm:inline-flex",
							onClick: () => ui.open("task"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Task"]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeButton, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/notifications",
							className: "relative rounded-full p-2 hover:bg-surface-2",
							"aria-label": "Notifications",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }), data.unread > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute top-1 right-1 size-2 rounded-full bg-accent" }) : null]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserButton, {})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					className: "mx-auto w-full max-w-7xl px-3 py-5 md:px-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FloatingDock, { pathname }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskDialog, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectDialog, {})
		]
	});
}
function FloatingDock({ pathname }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed right-4 bottom-4 z-30 flex flex-col gap-3 md:right-6 md:bottom-6",
		"aria-label": "Quick actions",
		children: [{
			to: "/nearby",
			label: "Nearby Share",
			icon: Wifi
		}, {
			to: "/chat",
			label: "Team Chat",
			icon: MessageSquare
		}].map(({ to, label, icon: Icon }) => {
			const active = pathname === to || pathname.startsWith(`${to}/`);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to,
				title: label,
				"aria-label": label,
				className: `keep-round group relative grid size-12 place-items-center rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 ${active ? "bg-ink text-bg" : "bg-accent text-accent-fg hover:bg-accent-hover"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "pointer-events-none absolute right-14 hidden rounded bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-bg group-hover:block",
					children: label
				})]
			}, to);
		})
	});
}
function HeaderSearch() {
	const router = useRouter();
	const [q, setQ] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		role: "search",
		className: "relative min-w-0 flex-1 md:max-w-md",
		onSubmit: (event) => {
			event.preventDefault();
			router.navigate({
				to: "/search",
				search: { q: q.trim() }
			});
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id: "header-search",
				value: q,
				onChange: (event) => setQ(event.target.value),
				placeholder: "Search projects, tasks, files",
				"aria-label": "Search the workspace",
				className: "h-10 w-full rounded-md border border-line bg-surface pr-12 pl-9 text-sm text-ink placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:outline-none"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
				className: "pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[10px] text-muted md:block",
				children: "Ctrl K"
			})
		]
	});
}
function TimerChip({ running, onStop }) {
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		if (!running) return;
		const id = window.setInterval(() => setNow(Date.now()), 1e3);
		return () => window.clearInterval(id);
	}, [running]);
	if (!running) return null;
	const elapsed = Math.max(0, Math.round((now - new Date(running.startedAt).getTime()) / 6e4));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		className: "hidden h-11 items-center gap-2 rounded-full bg-accent-soft px-3 text-xs font-semibold text-accent-ink md:inline-flex",
		onClick: () => void onStop(),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "size-3.5" }),
			minutesLabel(elapsed),
			" · ",
			running.taskTitle || running.projectName || "Timer",
			" · stop"
		]
	});
}
function ThemeButton() {
	const [dark, setDark] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setDark(document.documentElement.classList.contains("dark")), []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		className: "rounded-full p-2 hover:bg-surface-2",
		"aria-label": dark ? "Switch to light theme" : "Switch to dark theme",
		onClick: () => {
			const next = !document.documentElement.classList.contains("dark");
			document.documentElement.classList.toggle("dark", next);
			localStorage.setItem("pin-theme", next ? "dark" : "light");
			setDark(next);
		},
		children: dark ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "size-4" })
	});
}
function TaskDialog() {
	const ui = useUi();
	const client = useQueryClient();
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} }),
		enabled: ui.dialog === "task"
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers(),
		enabled: ui.dialog === "task"
	});
	const [projectId, setProjectId] = (0, import_react.useState)("");
	const [title, setTitle] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [status, setStatus] = (0, import_react.useState)("todo");
	const [priority, setPriority] = (0, import_react.useState)("medium");
	const [assigneeId, setAssigneeId] = (0, import_react.useState)("");
	const [dueDate, setDueDate] = (0, import_react.useState)("");
	const [kind, setKind] = (0, import_react.useState)("task");
	const [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (ui.dialog !== "task") return;
		setProjectId(ui.taskProjectId || projects.data?.[0]?.id || "");
	}, [
		ui.dialog,
		ui.taskProjectId,
		projects.data
	]);
	async function submit(event) {
		event.preventDefault();
		setBusy(true);
		try {
			const created = await createTask({ data: {
				projectId,
				title,
				description,
				status,
				priority,
				assigneeId: assigneeId || void 0,
				dueDate: dueDate || void 0,
				kind
			} });
			toast.success("Task created.");
			setTitle("");
			setDescription("");
			ui.close();
			await client.invalidateQueries();
			return created;
		} catch (error) {
			toast.error(errText(error));
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open: ui.dialog === "task",
		title: "New task",
		onClose: ui.close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "space-y-3",
			onSubmit: submit,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Project",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: projectId,
						onChange: (event) => setProjectId(event.target.value),
						required: true,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Select a project"
						}), (projects.data ?? []).filter((project) => project.status !== "archived").map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: project.id,
							children: [
								project.code,
								" · ",
								project.name
							]
						}, project.id))]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Title",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: title,
						onChange: (event) => setTitle(event.target.value),
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Description",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						value: description,
						onChange: (event) => setDescription(event.target.value)
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Type",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								value: kind,
								onChange: (event) => setKind(event.target.value),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "task",
									children: "Task"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "bug",
									children: "Bug"
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Status",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: status,
								onChange: (event) => setStatus(event.target.value),
								children: TASK_STATUSES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item,
									children: item.replaceAll("_", " ")
								}, item))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Priority",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: priority,
								onChange: (event) => setPriority(event.target.value),
								children: PRIORITIES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item,
									children: item
								}, item))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Assignee",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								value: assigneeId,
								onChange: (event) => setAssigneeId(event.target.value),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Unassigned"
								}), (members.data ?? []).filter((member) => member.status === "active").map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: member.userId,
									children: member.name
								}, member.userId))]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Due date",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "date",
								value: dueDate,
								onChange: (event) => setDueDate(event.target.value)
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					disabled: busy,
					children: busy ? "Saving…" : "Create task"
				})
			]
		})
	});
}
function ProjectDialog() {
	const ui = useUi();
	const client = useQueryClient();
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers(),
		enabled: ui.dialog === "project"
	});
	const [name, setName] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [status, setStatus] = (0, import_react.useState)("planning");
	const [priority, setPriority] = (0, import_react.useState)("medium");
	const [category, setCategory] = (0, import_react.useState)("Web");
	const [technologies, setTechnologies] = (0, import_react.useState)("");
	const [githubRepo, setGithubRepo] = (0, import_react.useState)("");
	const [targetDate, setTargetDate] = (0, import_react.useState)("");
	const [memberIds, setMemberIds] = (0, import_react.useState)([]);
	const [busy, setBusy] = (0, import_react.useState)(false);
	async function submit(event) {
		event.preventDefault();
		setBusy(true);
		try {
			await createProject({ data: {
				name,
				description,
				status,
				priority,
				category,
				technologies,
				githubRepo,
				targetDate: targetDate || void 0,
				memberIds
			} });
			toast.success("Project created.");
			setName("");
			setDescription("");
			ui.close();
			await client.invalidateQueries();
		} catch (error) {
			toast.error(errText(error));
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open: ui.dialog === "project",
		title: "New project",
		onClose: ui.close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "space-y-3",
			onSubmit: submit,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: name,
						onChange: (event) => setName(event.target.value),
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Description",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						value: description,
						onChange: (event) => setDescription(event.target.value)
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Status",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: status,
								onChange: (event) => setStatus(event.target.value),
								children: PROJECT_STATUSES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item,
									children: item.replaceAll("_", " ")
								}, item))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Priority",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: priority,
								onChange: (event) => setPriority(event.target.value),
								children: PRIORITIES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item,
									children: item
								}, item))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Category",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: category,
								onChange: (event) => setCategory(event.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Target date",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "date",
								value: targetDate,
								onChange: (event) => setTargetDate(event.target.value)
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Technologies",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: technologies,
						onChange: (event) => setTechnologies(event.target.value),
						placeholder: "Next.js, Postgres"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "GitHub repository",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: githubRepo,
						onChange: (event) => setGithubRepo(event.target.value),
						placeholder: "owner/name"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
					className: "mb-1 text-sm font-medium",
					children: "Team"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-h-32 space-y-1 overflow-auto rounded-md border border-line p-2",
					children: (members.data ?? []).filter((member) => member.status === "active").map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: memberIds.includes(member.userId),
								onChange: (event) => setMemberIds((current) => event.target.checked ? [...current, member.userId] : current.filter((id) => id !== member.userId))
							}),
							member.name,
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted",
								children: ROLE_LABEL[member.role] ?? member.role
							})
						]
					}, member.userId))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					disabled: busy,
					children: busy ? "Saving…" : "Create project"
				})
			]
		})
	});
}
//#endregion
export { WorkspaceFrame as n, hrefOf as r, NAV as t };
