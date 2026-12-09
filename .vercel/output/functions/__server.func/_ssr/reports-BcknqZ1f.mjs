import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { _ as labelOf, d as csvEscape, l as TASK_STATUS_LABEL, m as downloadText, p as downloadPdf, u as bytes, v as minutesLabel, y as shortDate } from "./format-bIM7_chS.mjs";
import { U as loadReport } from "./fns-Bs_uODrB.mjs";
import { c as Page, n as Button, r as Card } from "./ui-DetE83IR.mjs";
import { a as ResponsiveContainer, i as Bar, n as YAxis, o as Tooltip, r as XAxis, t as BarChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reports-BcknqZ1f.js
var import_jsx_runtime = require_jsx_runtime();
function ReportsPage() {
	const data = useQuery({
		queryKey: ["report"],
		queryFn: () => loadReport()
	}).data;
	if (!data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-40 animate-pulse rounded-lg bg-surface-2" });
	const lines = [
		`Prepared for ${data.viewer}`,
		`Storage ${bytes(data.storageBytes)}`,
		...data.tasksByStatus.map((row) => `${labelOf(TASK_STATUS_LABEL, row.status)}: ${row.count}`),
		...data.overdue.map((row) => `Overdue ${row.title} (${row.project}) ${shortDate(row.due)}`),
		...data.timeByProject.map((row) => `${row.name}: ${minutesLabel(row.minutes)}`)
	];
	function csv() {
		const header = [
			"section",
			"name",
			"value"
		];
		const rows = [
			...data.tasksByStatus.map((row) => [
				"status",
				row.status,
				row.count
			]),
			...data.openByPriority.map((row) => [
				"priority",
				row.priority,
				row.count
			]),
			...data.timeByProject.map((row) => [
				"time_project",
				row.name,
				row.minutes
			]),
			...data.timeByMember.map((row) => [
				"time_member",
				row.name,
				row.minutes
			]),
			...data.overdue.map((row) => [
				"overdue",
				`${row.project} ${row.title}`,
				row.due
			])
		];
		downloadText("pincode-report.csv", "text/csv", [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n"));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Reports",
		lede: "Figures from tasks, time logs, and stored files.",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "outline",
			onClick: csv,
			children: "Export CSV"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "outline",
			onClick: () => downloadPdf("pincode-report.pdf", "PINCODE IT report", lines),
			children: "Export PDF"
		})] }),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 text-sm font-semibold",
					children: "Tasks by status"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-56",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
						width: "100%",
						height: "100%",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
							data: data.tasksByStatus.map((row) => ({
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
									angle: -20,
									height: 50,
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
									fill: "var(--color-accent)"
								})
							]
						})
					})
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 text-sm font-semibold",
					children: "Time by project, 30 days"
				}), data.timeByProject.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "No time logged."
				}) : data.timeByProject.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "flex justify-between py-1 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: minutesLabel(row.minutes) })]
				}, row.name))] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 text-sm font-semibold",
					children: "Time by person, 7 days"
				}), data.timeByMember.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "flex justify-between py-1 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: minutesLabel(row.minutes) })]
				}, row.name))] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mb-2 text-sm font-semibold",
						children: "Overdue"
					}),
					data.overdue.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "None."
					}) : data.overdue.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "py-1 text-sm",
						children: [
							row.title,
							" · ",
							row.project,
							" · ",
							shortDate(row.due)
						]
					}, row.title + row.due)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 text-xs text-muted",
						children: ["Stored files ", bytes(data.storageBytes)]
					})
				] })
			]
		})
	});
}
var SplitComponent = ReportsPage;
//#endregion
export { SplitComponent as component };
