import { o as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as shortStamp, h as errText, t as DOC_LABEL } from "./format-bIM7_chS.mjs";
import { F as loadDoc, H as loadProjects, I as loadDocs, W as loadRevisions, h as deleteDoc, pt as saveDoc, ut as restoreRevision } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, d as Textarea, i as Empty, l as Select, n as Button, o as Input, r as Card } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/knowledge-ZJJzYKdT.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function KnowledgeIndex({ category, project, q }) {
	const docs = useQuery({
		queryKey: [
			"docs",
			category ?? "",
			project ?? "",
			q ?? ""
		],
		queryFn: () => loadDocs({ data: {
			category,
			projectId: project,
			q
		} })
	});
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: category ? DOC_LABEL[category] ?? "Knowledge" : "Knowledge base",
		lede: "Notes, decisions, and procedures saved with the project they belong to.",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/knowledge/$id",
			params: { id: "new" },
			className: "pin-btn-primary inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold",
			children: "New page"
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				defaultValue: q ?? "",
				placeholder: "Search docs",
				onBlur: (event) => {
					const params = new URLSearchParams();
					if (category) params.set("category", category);
					if (project) params.set("project", project);
					if (event.target.value) params.set("q", event.target.value);
					window.location.assign(`/knowledge${params.toString() ? `?${params}` : ""}`);
				}
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
				value: project ?? "",
				onChange: (event) => {
					const params = new URLSearchParams();
					if (category) params.set("category", category);
					if (event.target.value) params.set("project", event.target.value);
					window.location.assign(`/knowledge${params.toString() ? `?${params}` : ""}`);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "",
					children: "All projects"
				}), (projects.data ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: item.id,
					children: item.name
				}, item.id))]
			})]
		}), (docs.data ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			title: "No documents",
			body: "Write the first page so the team can find the decision later."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: (docs.data ?? []).map((doc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/knowledge/$id",
				params: { id: doc.id },
				className: "block rounded-md border border-line bg-surface px-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: doc.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "mt-1 block text-xs text-muted",
					children: [
						DOC_LABEL[doc.category] ?? doc.category,
						" · ",
						doc.ownerName,
						" · ",
						shortStamp(doc.updatedAt)
					]
				})]
			}, doc.id))
		})]
	});
}
function DocEditor({ id }) {
	const client = useQueryClient();
	const creating = id === "new";
	const loaded = useQuery({
		queryKey: ["doc", id],
		queryFn: () => loadDoc({ data: { id } }),
		enabled: !creating
	});
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const revisions = useQuery({
		queryKey: ["revisions", id],
		queryFn: () => loadRevisions({ data: { documentId: id } }),
		enabled: !creating
	});
	const doc = loaded.data?.doc;
	const [title, setTitle] = (0, import_react.useState)(doc?.title ?? "");
	const [body, setBody] = (0, import_react.useState)(doc?.body ?? "");
	const [category, setCategory] = (0, import_react.useState)(doc?.category ?? "documentation");
	const [projectId, setProjectId] = (0, import_react.useState)(doc?.projectId ?? "");
	(0, import_react.useEffect)(() => {
		if (!doc) return;
		setTitle(doc.title);
		setBody(doc.body);
		setCategory(doc.category);
		setProjectId(doc.projectId ?? "");
	}, [doc]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: creating ? "New document" : title || "Document",
		lede: "Markdown-style text. Saving keeps a revision you can restore.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "space-y-3",
				onSubmit: async (event) => {
					event.preventDefault();
					try {
						const saved = await saveDoc({ data: {
							id: creating ? void 0 : id,
							title,
							body,
							category,
							projectId: projectId || null
						} });
						toast.success("Document saved.");
						await client.invalidateQueries();
						if (creating) window.location.assign(`/knowledge/${saved.doc.id}`);
					} catch (error) {
						toast.error(errText(error));
					}
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Title",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: title,
							onChange: (event) => setTitle(event.target.value),
							required: true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Category",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							value: category,
							onChange: (event) => setCategory(event.target.value),
							children: Object.entries(DOC_LABEL).map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value,
								children: label
							}, value))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Project",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: projectId ?? "",
							onChange: (event) => setProjectId(event.target.value),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Workspace-wide"
							}), (projects.data ?? []).map((project) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: project.id,
								children: project.name
							}, project.id))]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Body",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							className: "min-h-64 font-mono",
							value: body,
							onChange: (event) => setBody(event.target.value)
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							children: "Save"
						}), !creating ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: async () => {
								await deleteDoc({ data: { id } });
								window.location.assign("/knowledge");
							},
							children: "Delete"
						}) : null]
					})
				]
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 text-sm font-semibold",
					children: "Preview"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Markdown, { text: body })] }), !creating ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-semibold",
						children: "Revisions"
					}),
					(revisions.data ?? []).map((revision) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex items-center justify-between text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: shortStamp(revision.createdAt) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "text-xs text-accent",
							onClick: async () => {
								await restoreRevision({ data: { revisionId: revision.id } });
								await client.invalidateQueries();
								toast.success("Revision restored.");
							},
							children: "Restore"
						})]
					}, revision.id)),
					(loaded.data?.children ?? []).length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold",
							children: "Nested pages"
						}), loaded.data?.children.map((child) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/knowledge/$id",
							params: { id: child.id },
							className: "block text-sm text-accent",
							children: child.title
						}, child.id))]
					}) : null
				] }) : null]
			})]
		})
	});
}
function Markdown({ text }) {
	const lines = text.split("\n");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-2 text-sm",
		children: lines.map((line, index) => {
			if (line.startsWith("### ")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "font-semibold",
				children: line.slice(4)
			}, index);
			if (line.startsWith("## ")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-semibold",
				children: line.slice(3)
			}, index);
			if (line.startsWith("# ")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: line.slice(2)
			}, index);
			if (line.startsWith("- ")) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "pl-3",
				children: ["• ", line.slice(2)]
			}, index);
			if (line.startsWith("```")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-mono text-xs text-muted",
				children: line
			}, index);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "whitespace-pre-wrap",
				children: line || " "
			}, index);
		})
	});
}
//#endregion
export { KnowledgeIndex as n, DocEditor as t };
