import { o as __toESM } from "../_runtime.mjs";
import { d as isAdmin } from "./pure-CVtbND6U.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as shortStamp, h as errText } from "./format-bIM7_chS.mjs";
import { C as githubBrowse, mt as saveGithub, n as boot } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, i as Empty, n as Button, o as Input, r as Card } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/github-CNjvm0N5.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function GithubPage() {
	const client = useQueryClient();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const [repo, setRepo] = (0, import_react.useState)("");
	const browse = useQuery({
		queryKey: ["github", repo],
		queryFn: () => githubBrowse({ data: { repo } })
	});
	const admin = isAdmin(session.data?.member?.role ?? "");
	const data = browse.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "GitHub",
		lede: "Optional. The rest of the workspace keeps working when GitHub is offline or not connected. Tokens stay on the server.",
		children: [
			admin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "grid gap-3 md:grid-cols-2",
				onSubmit: async (event) => {
					event.preventDefault();
					const form = new FormData(event.currentTarget);
					try {
						await saveGithub({ data: {
							token: String(form.get("token") ?? ""),
							webhookSecret: String(form.get("secret") ?? "")
						} });
						toast.success("GitHub settings stored.");
						await client.invalidateQueries({ queryKey: ["github"] });
						event.currentTarget.reset();
					} catch (error) {
						toast.error(errText(error));
					}
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Personal access token",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							name: "token",
							type: "password",
							autoComplete: "off",
							placeholder: "Leave blank to keep the current token"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Webhook secret",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							name: "secret",
							type: "password",
							autoComplete: "off",
							placeholder: "Used to verify /api/github/webhook"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							children: "Save"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							onClick: async () => {
								await saveGithub({ data: { clearToken: true } });
								await client.invalidateQueries({ queryKey: ["github"] });
							},
							children: "Clear token"
						})]
					})
				]
			}) }) : null,
			browse.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
				title: "GitHub request failed",
				body: errText(browse.error)
			}) : null,
			data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm",
					children: [data.connected ? `Connected as ${data.login}` : "Not connected", data.webhook ? " · webhook secret set" : ""]
				}),
				data.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-md bg-warn-soft px-3 py-2 text-sm text-warn",
					children: data.error
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: (data.repos ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: `rounded-md border px-3 py-2 text-sm ${repo === item.repo ? "border-accent bg-accent-soft" : "border-line bg-surface"}`,
						onClick: () => setRepo(item.repo),
						children: [item.name, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-xs text-muted",
							children: item.repo
						})]
					}, item.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Repository",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: repo,
						onChange: (event) => setRepo(event.target.value),
						placeholder: "owner/name"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 lg:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepoList, {
							title: "Branches",
							rows: (data.branches ?? []).map((name) => ({
								id: name,
								title: name,
								meta: ""
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepoList, {
							title: "Commits",
							rows: (data.commits ?? []).map((item) => ({
								id: item.id,
								title: item.title,
								meta: item.by,
								href: item.url
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepoList, {
							title: "Pull requests",
							rows: (data.pulls ?? []).map((item) => ({
								id: item.id,
								title: item.title,
								meta: item.state,
								href: item.url
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepoList, {
							title: "Issues",
							rows: (data.issues ?? []).map((item) => ({
								id: item.id,
								title: item.title,
								meta: item.state,
								href: item.url
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepoList, {
							title: "Releases",
							rows: (data.releases ?? []).map((item) => ({
								id: item.id,
								title: item.title,
								meta: item.state,
								href: item.url
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Stored webhook events"
						}), (data.events ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "None yet."
						}) : data.events.map((event) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-sm",
							children: [
								event.event,
								" · ",
								event.repo,
								" · ",
								event.summary,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-muted",
									children: shortStamp(event.createdAt)
								})
							]
						}, event.id))] })
					]
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" })
		]
	});
}
function RepoList({ title, rows }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
		className: "text-sm font-semibold",
		children: title
	}), rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-2 text-sm text-muted",
		children: "Nothing loaded."
	}) : rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
		className: "mt-2 text-sm",
		children: [
			row.href ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
				className: "text-accent",
				href: row.href,
				target: "_blank",
				rel: "noreferrer",
				children: row.title
			}) : row.title,
			" ",
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted",
				children: row.meta
			})
		]
	}, row.id))] });
}
var SplitComponent = GithubPage;
//#endregion
export { SplitComponent as component };
