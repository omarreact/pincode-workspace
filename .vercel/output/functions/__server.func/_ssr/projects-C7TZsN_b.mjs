import { o as __toESM } from "../_runtime.mjs";
import { d as isAdmin, s as canManageProjects } from "./pure-CVtbND6U.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { o as Route$12 } from "./router-BhQHMSdq.mjs";
import { t as useUi } from "./ui-store-jwEOnOP1.mjs";
import { _ as labelOf, a as PROJECT_STATUS_LABEL, h as errText, r as PRIORITY_LABEL, y as shortDate } from "./format-bIM7_chS.mjs";
import { H as loadProjects, Y as loadTemplates, _t as saveTemplate, d as createFromTemplate, i as clearSamples, n as boot, v as deleteTemplate } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page$1, d as Textarea, i as Empty, n as Button, o as Input, p as statusTone, r as Card, t as Badge } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/projects-C7TZsN_b.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Projects({ status, view }) {
	const client = useQueryClient();
	const ui = useUi();
	const role = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	}).data?.member?.role ?? "viewer";
	const projects = useQuery({
		queryKey: ["projects", status ?? "all"],
		queryFn: () => loadProjects({ data: { status } })
	});
	const templates = useQuery({
		queryKey: ["templates"],
		queryFn: () => loadTemplates(),
		enabled: view === "templates"
	});
	const [name, setName] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [outline, setOutline] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)("Web");
	async function addTemplate(event) {
		event.preventDefault();
		try {
			await saveTemplate({ data: {
				name,
				description,
				category,
				taskOutline: outline
			} });
			setName("");
			setDescription("");
			setOutline("");
			toast.success("Template saved.");
			await client.invalidateQueries({ queryKey: ["templates"] });
		} catch (error) {
			toast.error(errText(error));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page$1, {
		title: view === "templates" ? "Project templates" : status ? `${labelOf(PROJECT_STATUS_LABEL, status)} projects` : "All projects",
		lede: "Projects you are allowed to see. Progress is calculated from real tasks.",
		actions: canManageProjects(role) && view !== "templates" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			onClick: () => ui.open("project"),
			children: "New project"
		}) : null,
		children: view === "templates" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				canManageProjects(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "grid gap-3",
					onSubmit: addTemplate,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Template name",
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
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Starter tasks, one per line",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								value: outline,
								onChange: (event) => setOutline(event.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Category",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: category,
								onChange: (event) => setCategory(event.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							children: "Save template"
						})
					]
				}) }) : null,
				(templates.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "No templates",
					body: "Save a template when a project shape should be reused."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-3 md:grid-cols-2",
					children: (templates.data ?? []).map((template) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-semibold",
							children: template.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-muted",
							children: template.description || template.category
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex gap-2",
							children: [canManageProjects(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								onClick: async () => {
									try {
										const created = await createFromTemplate({ data: { templateId: template.id } });
										toast.success("Project created from template.");
										await client.invalidateQueries();
										return created;
									} catch (error) {
										toast.error(errText(error));
									}
								},
								children: "Use template"
							}) : null, isAdmin(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: async () => {
									await deleteTemplate({ data: { id: template.id } });
									await client.invalidateQueries({ queryKey: ["templates"] });
								},
								children: "Delete"
							}) : null]
						})
					] }, template.id))
				}),
				isAdmin(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-semibold",
						children: "Sample project names"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "These are labeled samples only. They do not invent tasks, people, or progress. You can remove them at any time."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: async () => {
								try {
									const { loadSamples } = await import("./fns-Bs_uODrB.mjs").then((n) => n.S).then((n) => n.S);
									await loadSamples();
									toast.success("Sample projects loaded.");
									await client.invalidateQueries();
								} catch (error) {
									toast.error(errText(error));
								}
							},
							children: "Load samples"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: async () => {
								try {
									await clearSamples();
									toast.success("Sample projects removed.");
									await client.invalidateQueries();
								} catch (error) {
									toast.error(errText(error));
								}
							},
							children: "Remove samples"
						})]
					})
				] }) : null
			]
		}) : (projects.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "No projects in this view",
			body: "Create a project, or load the labeled sample names if you are an administrator.",
			action: canManageProjects(role) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				onClick: () => ui.open("project"),
				children: "Create project"
			}) : null
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3 md:grid-cols-2",
			children: (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/projects/$id",
				params: { id: project.id },
				className: "rounded-lg border border-line bg-surface p-4 hover:border-accent",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs text-muted",
							children: project.code
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: project.name
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							tone: statusTone(project.status),
							children: labelOf(PROJECT_STATUS_LABEL, project.status)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 line-clamp-2 text-sm text-muted",
						children: project.description || "No description yet."
					}),
					project.isSample ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-warn",
						children: "Sample record. Not an operational project."
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 h-1.5 rounded-full bg-surface-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-1.5 rounded-full bg-accent",
							style: { width: `${project.taskTotal ? Math.round(project.taskDone / project.taskTotal * 100) : 0}%` }
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-xs text-muted",
						children: [
							labelOf(PRIORITY_LABEL, project.priority),
							" · ",
							project.taskDone,
							"/",
							project.taskTotal,
							" tasks",
							project.overdue ? ` · ${project.overdue} overdue` : "",
							" · due ",
							shortDate(project.targetDate)
						]
					})
				]
			}, project.id))
		})
	});
}
function Page() {
	const search = Route$12.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Projects, {
		status: search.status,
		view: search.view
	});
}
//#endregion
export { Page as component };
