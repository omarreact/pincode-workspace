import { o as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as shortStamp, h as errText, s as ROLE_LABEL, u as bytes } from "./format-bIM7_chS.mjs";
import { G as loadSettings, K as loadStorage, M as loadBackups, R as loadHealth, gt as saveSettings, j as loadAudit, lt as restoreBackup, s as createBackup } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, i as Empty, n as Button, o as Input, r as Card, t as Badge } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-B8eEJbQH.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SettingsPage() {
	const client = useQueryClient();
	const data = useQuery({
		queryKey: ["settings"],
		queryFn: () => loadSettings()
	}).data;
	if (!data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "General settings",
		lede: "Workspace name, storage quota, and how many backups to keep.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "grid max-w-lg gap-3",
			onSubmit: async (event) => {
				event.preventDefault();
				const form = new FormData(event.currentTarget);
				try {
					await saveSettings({ data: {
						name: String(form.get("name")),
						quotaGb: Number(form.get("quota")),
						retention: Number(form.get("retention"))
					} });
					toast.success("Settings saved.");
					await client.invalidateQueries({ queryKey: ["settings"] });
				} catch (error) {
					toast.error(errText(error));
				}
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Workspace name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "name",
						defaultValue: data.name
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Storage quota (GB)",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "quota",
						type: "number",
						min: 1,
						max: 200,
						defaultValue: Math.round(data.quotaBytes / 1073741824)
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Backup retention",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						name: "retention",
						type: "number",
						min: 1,
						max: 90,
						defaultValue: data.retention
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: [
						"GitHub ",
						data.githubOn ? "token stored" : "not connected",
						" · webhook ",
						data.webhookOn ? "secret stored" : "not set"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					children: "Save"
				})
			]
		}) })
	});
}
function StoragePage() {
	const storage = useQuery({
		queryKey: ["storage"],
		queryFn: () => loadStorage()
	});
	const data = storage.data;
	if (storage.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Storage report unavailable",
		body: errText(storage.error)
	});
	if (!data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" });
	const ratio = data.quotaBytes ? data.usedBytes / data.quotaBytes : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Storage",
		lede: "Usage of files kept with the workspace.",
		children: [
			ratio > .85 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-md bg-warn-soft px-3 py-2 text-sm text-warn",
				children: "Storage is above 85%. Raise the quota or empty trash."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 md:grid-cols-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Used"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-semibold",
						children: bytes(data.usedBytes)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [
							"of ",
							bytes(data.quotaBytes),
							" · ",
							data.fileCount,
							" files"
						]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Trash"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-semibold",
						children: bytes(data.trashBytes)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [data.trashCount, " files"]
					})
				] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: data.byProject.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "flex justify-between py-1 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					row.files,
					" · ",
					bytes(row.bytes)
				] })]
			}, row.name)) })
		]
	});
}
function HealthPage() {
	const health = useQuery({
		queryKey: ["health"],
		queryFn: () => loadHealth(),
		refetchInterval: 15e3
	});
	const data = health.data;
	if (health.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Health check failed",
		body: errText(health.error)
	});
	if (!data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Server health",
		lede: "Database reachability, storage, and who is active. Chat uses server-sent events with polling if the stream drops. History remains after a restart when Postgres and the data directory are configured.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-3 md:grid-cols-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Database"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-semibold",
						children: data.ok ? "Responding" : "Down"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [data.dbMs, " ms"]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Active members"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-semibold",
						children: data.online
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [
							"of ",
							data.members,
							" recently seen"
						]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Storage"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xl font-semibold",
						children: bytes(data.usedBytes)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [
							data.lowStorage ? "Running low" : "Within quota",
							" · ",
							data.storageDriver,
							" · ",
							data.database
						]
					})
				] })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-xs text-muted",
			children: [
				"Checked ",
				shortStamp(data.checkedAt),
				". This view does not show CPU or disk from the host; those stay on the machine running the app."
			]
		})]
	});
}
function AuditPage() {
	const audit = useQuery({
		queryKey: ["audit"],
		queryFn: () => loadAudit()
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Security and audit",
		lede: "Administrative and workspace actions. Message deletions stay in the conversation as removed entries.",
		children: (audit.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "No audit entries",
			body: "Actions such as setup, backups, and project changes are recorded here."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: (audit.data ?? []).map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "border-t border-line py-2 text-sm first:border-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: row.actor
				}),
				" ",
				row.action,
				" · ",
				row.detail,
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted",
					children: shortStamp(row.createdAt)
				})
			]
		}, row.id)) })
	});
}
function BackupsPage() {
	const client = useQueryClient();
	const backups = useQuery({
		queryKey: ["backups"],
		queryFn: () => loadBackups()
	});
	const settings = useQuery({
		queryKey: ["settings"],
		queryFn: () => loadSettings()
	});
	const [note, setNote] = (0, import_react.useState)("");
	const [confirm, setConfirm] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Backups",
		lede: "Archives are written outside the database, under the data directory, and include file bytes. Restore checks checksums and takes a safety snapshot first.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "flex flex-wrap gap-2",
			onSubmit: async (event) => {
				event.preventDefault();
				try {
					await createBackup({ data: { note } });
					setNote("");
					toast.success("Backup saved.");
					await client.invalidateQueries({ queryKey: ["backups"] });
				} catch (error) {
					toast.error(errText(error));
				}
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				value: note,
				onChange: (event) => setNote(event.target.value),
				placeholder: "Note"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "submit",
				children: "Create backup"
			})]
		}) }), (backups.data ?? []).map((backup) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: backup.note || "Snapshot"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted",
				children: [
					backup.actor,
					" · ",
					shortStamp(backup.createdAt),
					" · ",
					bytes(backup.sizeBytes),
					" · ",
					backup.location,
					backup.checksum ? ` · ${backup.checksum.slice(0, 12)}` : ""
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-2 flex flex-wrap gap-2",
				onSubmit: async (event) => {
					event.preventDefault();
					try {
						await restoreBackup({ data: {
							id: backup.id,
							confirm
						} });
						toast.success("Restore finished.");
						await client.invalidateQueries();
					} catch (error) {
						toast.error(errText(error));
					}
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: confirm,
					onChange: (event) => setConfirm(event.target.value),
					placeholder: `Type ${settings.data?.name ?? "workspace name"}`
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					variant: "outline",
					children: "Restore"
				})]
			})
		] }, backup.id))]
	});
}
function RolesPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Roles and permissions",
		lede: "These rules are checked on the server for every change.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: [
					["Super Admin", "Users, storage, backups, audit, every project"],
					["Administrator", "Projects, team, tasks, files, settings"],
					["Project Manager", "Assigned projects, tasks, discussions, announcements"],
					["Developer", "Assigned projects, tasks, files, documentation"],
					["Designer", "Assigned projects, design files, own tasks"],
					["Viewer", "Read-only on permitted projects"]
				].map(([role, access]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: role
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: access
				})] }, role))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted",
				children: [
					"Role labels: ",
					Object.values(ROLE_LABEL).join(", "),
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
				tone: "neutral",
				children: "Server enforced"
			})
		]
	});
}
//#endregion
export { SettingsPage as a, RolesPage as i, BackupsPage as n, StoragePage as o, HealthPage as r, AuditPage as t };
