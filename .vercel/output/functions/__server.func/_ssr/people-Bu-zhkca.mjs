import { o as __toESM } from "../_runtime.mjs";
import { d as isAdmin } from "./pure-CVtbND6U.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as shortStamp, h as errText, o as ROLES, s as ROLE_LABEL, v as minutesLabel } from "./format-bIM7_chS.mjs";
import { A as loadActivity, B as loadNotifications, D as listDepartments, E as issuePasswordReset, Et as updateMember, O as listInvites, T as inviteMember, Tt as updateMe, Z as loadWorkload, ct as renameDepartment, dt as revokeInvite, it as readAllNotifications, k as listMembers, n as boot, ot as readNotification } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, i as Empty, l as Select, n as Button, o as Input, r as Card, t as Badge } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/people-Bu-zhkca.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TeamPage({ tab }) {
	const client = useQueryClient();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers()
	});
	const departments = useQuery({
		queryKey: ["departments"],
		queryFn: () => listDepartments(),
		enabled: tab === "departments"
	});
	const workload = useQuery({
		queryKey: ["workload"],
		queryFn: () => loadWorkload(),
		enabled: tab === "workload"
	});
	const admin = isAdmin(session.data?.member?.role ?? "");
	const [email, setEmail] = (0, import_react.useState)("");
	const [role, setRole] = (0, import_react.useState)("developer");
	const [name, setName] = (0, import_react.useState)("");
	const invites = useQuery({
		queryKey: ["invites"],
		queryFn: () => listInvites(),
		enabled: admin
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: tab === "departments" ? "Departments" : tab === "workload" ? "Workload" : "Team",
		lede: "People who can sign in. Permissions are enforced on the server, not only in this list.",
		children: tab === "workload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: (workload.data ?? []).map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: row.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						ROLE_LABEL[row.role] ?? row.role,
						" · ",
						row.department
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm",
					children: [
						row.openTasks,
						" open · ",
						minutesLabel(row.minutesWeek),
						" this week"
					]
				})]
			}, row.userId))
		}) : tab === "departments" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-3",
			children: (departments.data ?? []).map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
					row.department,
					" · ",
					row.members
				] }), admin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rename, {
					from: row.department,
					onDone: () => client.invalidateQueries({ queryKey: ["departments"] })
				}) : null]
			}, row.department))
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [admin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "grid gap-2 md:grid-cols-4",
			onSubmit: async (event) => {
				event.preventDefault();
				try {
					await inviteMember({ data: {
						email,
						role,
						name
					} });
					setEmail("");
					setName("");
					toast.success("Invite recorded. They join with that role when they sign up with this email.");
					await client.invalidateQueries({ queryKey: ["invites"] });
				} catch (error) {
					toast.error(errText(error));
				}
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: name,
					onChange: (event) => setName(event.target.value),
					placeholder: "Name"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					type: "email",
					value: email,
					onChange: (event) => setEmail(event.target.value),
					placeholder: "Email",
					required: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
					value: role,
					onChange: (event) => setRole(event.target.value),
					children: ROLES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: item,
						children: ROLE_LABEL[item]
					}, item))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					children: "Invite"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-3 space-y-1",
			children: (invites.data ?? []).map((invite) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					invite.email,
					" · ",
					ROLE_LABEL[invite.role] ?? invite.role
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "text-xs text-danger",
					onClick: async () => {
						await revokeInvite({ data: { id: invite.id } });
						await client.invalidateQueries({ queryKey: ["invites"] });
					},
					children: "Revoke"
				})]
			}, invite.id))
		})] }) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-2",
			children: (members.data ?? []).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/team/$id",
				params: { id: member.userId },
				className: "flex items-center justify-between rounded-md border border-line bg-surface px-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block font-medium",
					children: member.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs text-muted",
					children: [
						member.email,
						" · ",
						member.jobTitle || "No title",
						" · ",
						member.department
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-right text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						tone: member.status === "active" ? "ok" : "warn",
						children: member.status
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-1 block text-muted",
						children: ROLE_LABEL[member.role] ?? member.role
					})]
				})]
			}, member.userId))
		})] })
	});
}
function Rename({ from, onDone }) {
	const [to, setTo] = (0, import_react.useState)(from);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "flex gap-2",
		onSubmit: async (event) => {
			event.preventDefault();
			await renameDepartment({ data: {
				from,
				to
			} });
			onDone();
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
			value: to,
			onChange: (event) => setTo(event.target.value)
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			type: "submit",
			variant: "outline",
			children: "Rename"
		})]
	});
}
function PersonPage({ id }) {
	const client = useQueryClient();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers()
	});
	const person = (members.data ?? []).find((member) => member.userId === id);
	const self = session.data?.member?.userId === id;
	const admin = isAdmin(session.data?.member?.role ?? "");
	if (!person) return members.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Member not found",
		body: "They may have been removed."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: person.name,
		lede: `${person.email} · last active ${shortStamp(person.lastActiveAt)}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: self ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "grid gap-3 md:grid-cols-2",
			onSubmit: async (event) => {
				event.preventDefault();
				const form = new FormData(event.currentTarget);
				await updateMe({ data: {
					name: String(form.get("name") ?? ""),
					jobTitle: String(form.get("job") ?? ""),
					department: String(form.get("department") ?? ""),
					notifyTasks: form.get("tasks") === "on",
					notifyMentions: form.get("mentions") === "on",
					notifyFiles: form.get("files") === "on"
				} });
				toast.success("Profile saved.");
				await client.invalidateQueries();
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "name",
						defaultValue: person.name
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Job title",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "job",
						defaultValue: person.jobTitle
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Department",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "department",
						defaultValue: person.department
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								name: "tasks",
								defaultChecked: person.notifyTasks
							}), " Task notifications"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								name: "mentions",
								defaultChecked: person.notifyMentions
							}), " Mention notifications"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								name: "files",
								defaultChecked: person.notifyFiles
							}), " File notifications"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					children: "Save profile"
				})
			]
		}) : admin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "grid gap-3 md:grid-cols-2",
			onSubmit: async (event) => {
				event.preventDefault();
				const form = new FormData(event.currentTarget);
				try {
					await updateMember({ data: {
						userId: id,
						name: String(form.get("name")),
						jobTitle: String(form.get("job")),
						department: String(form.get("department")),
						role: String(form.get("role")),
						status: String(form.get("status"))
					} });
					toast.success("Member updated.");
					await client.invalidateQueries();
				} catch (error) {
					toast.error(errText(error));
				}
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "name",
						defaultValue: person.name
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Job title",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "job",
						defaultValue: person.jobTitle
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Department",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "department",
						defaultValue: person.department
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Role",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
						name: "role",
						defaultValue: person.role,
						children: ROLES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: item,
							children: ROLE_LABEL[item]
						}, item))
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Status",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						name: "status",
						defaultValue: person.status,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "active",
								children: "Active"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "pending",
								children: "Pending"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "suspended",
								children: "Suspended"
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						children: "Save member"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						onClick: async () => {
							try {
								const issued = await issuePasswordReset({ data: { userId: id } });
								toast.success(`Reset code: ${issued.token}`);
							} catch (error) {
								toast.error(errText(error));
							}
						},
						children: "Issue password reset"
					})]
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-sm text-muted",
			children: [
				ROLE_LABEL[person.role],
				" in ",
				person.department,
				". ",
				person.jobTitle
			]
		}) })
	});
}
function NotificationsPage() {
	const client = useQueryClient();
	const notes = useQuery({
		queryKey: ["notes"],
		queryFn: () => loadNotifications()
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Notifications",
		lede: "Assignments, mentions, deadlines, and shares.",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "outline",
			onClick: async () => {
				await readAllNotifications();
				await client.invalidateQueries();
			},
			children: "Mark all read"
		}),
		children: (notes.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "You are caught up",
			body: "New assignments and mentions will land here."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: (notes.data ?? []).map((note) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				className: `block w-full rounded-md border border-line px-3 py-3 text-left ${note.readAt ? "bg-surface text-muted" : "bg-surface"}`,
				onClick: async () => {
					await readNotification({ data: { id: note.id } });
					if (note.href) window.location.assign(note.href);
					await client.invalidateQueries();
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-sm font-medium",
					children: note.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs text-muted",
					children: [
						note.body,
						" · ",
						shortStamp(note.createdAt)
					]
				})]
			}, note.id))
		})
	});
}
function ActivityPage() {
	const feed = useQuery({
		queryKey: ["activity"],
		queryFn: () => loadActivity()
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Activity",
		lede: "What changed across projects you can see.",
		children: (feed.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "No activity yet",
			body: "Creating a project or task writes the first entry."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: (feed.data ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "border-t border-line py-2 text-sm first:border-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: item.actor
				}),
				" ",
				item.detail || item.action,
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted",
					children: shortStamp(item.createdAt)
				})
			]
		}, item.id)) })
	});
}
//#endregion
export { TeamPage as i, NotificationsPage as n, PersonPage as r, ActivityPage as t };
