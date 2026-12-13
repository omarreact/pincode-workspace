import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { S as useNavigate, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { $ as FileText, D as Paperclip, M as MessageSquare, S as Search, V as ListChecks, Z as FolderKanban } from "../_libs/lucide-react.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { m as Route$29 } from "./router-B6T6t5_3.mjs";
import { c as Page$1, o as Input } from "./ui-BVP0V5YP.mjs";
import { Et as searchWorkspace } from "./fns-B5jrXEDL.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/search-BZA_rdl0.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ICONS = {
	Projects: FolderKanban,
	Tasks: ListChecks,
	Documents: FileText,
	Files: Paperclip,
	Messages: MessageSquare
};
function SearchPage({ q }) {
	const navigate = useNavigate();
	const [text, setText] = (0, import_react.useState)(q);
	(0, import_react.useEffect)(() => setText(q), [q]);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => {
			if (text.trim() !== q.trim()) navigate({
				to: "/search",
				search: { q: text.trim() },
				replace: true
			});
		}, 250);
		return () => window.clearTimeout(t);
	}, [
		text,
		q,
		navigate
	]);
	const enabled = q.trim().length >= 2;
	const query = useQuery({
		queryKey: ["search", q.trim()],
		queryFn: () => searchWorkspace({ data: { q: q.trim() } }),
		enabled
	});
	const groups = (0, import_react.useMemo)(() => {
		const d = query.data;
		if (!d) return [];
		return [
			{
				label: "Projects",
				items: d.projects.map((i) => ({
					...i,
					to: `/projects/${i.id}`
				}))
			},
			{
				label: "Tasks",
				items: d.tasks.map((i) => ({
					...i,
					to: `/tasks?task=${i.id}`
				}))
			},
			{
				label: "Documents",
				items: d.documents.map((i) => ({
					...i,
					to: `/knowledge/${i.id}`
				}))
			},
			{
				label: "Files",
				items: d.files.map((i) => ({
					...i,
					to: `/files/${i.id}`
				}))
			},
			{
				label: "Messages",
				items: d.messages.map((i) => ({
					...i,
					to: `/chat/${i.id}`
				}))
			}
		].filter((g) => g.items.length);
	}, [query.data]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page$1, {
		title: "Search",
		lede: "Find projects, tasks, documents, files and messages you have access to.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative max-w-2xl",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				autoFocus: true,
				value: text,
				onChange: (e) => setText(e.target.value),
				placeholder: "Type at least 2 characters",
				className: "pl-9",
				"aria-label": "Search the workspace"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-6 space-y-6",
			children: [
				!enabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "Start typing to see results here."
				}) : null,
				enabled && query.isFetching && !query.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "Searching…"
				}) : null,
				enabled && query.data && groups.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted",
					children: [
						"Nothing matched “",
						q.trim(),
						"”."
					]
				}) : null,
				groups.map((g) => {
					const Icon = ICONS[g.label];
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-3.5" }),
							" ",
							g.label,
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-normal",
								children: [
									"(",
									g.items.length,
									")"
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "divide-y divide-line overflow-hidden rounded-md border border-line bg-surface",
						children: g.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: item.to,
							className: "flex items-center justify-between gap-4 px-4 py-2.5 text-sm hover:bg-surface-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 truncate font-medium",
								children: item.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0 text-xs text-muted",
								children: item.hint
							})]
						}) }, item.to + item.label))
					})] }, g.label);
				})
			]
		})]
	});
}
function Page() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchPage, { q: Route$29.useSearch().q });
}
//#endregion
export { Page as component };
