import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { T as useRouter, x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { v as BrandLockup } from "./router-B6T6t5_3.mjs";
import { a as Field, n as Button, o as Input, u as SkeletonPage } from "./ui-BVP0V5YP.mjs";
import { h as errText } from "./format-bIM7_chS.mjs";
import { n as boot, o as completeSetup } from "./fns-B5jrXEDL.mjs";
import { n as useCurrentUserState } from "./use-current-user-BD5_jwgc.mjs";
import { t as RedirectToSignIn } from "./gates-BRxiPuKS.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/setup-C4dIiKdL.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SetupPage() {
	const { user, isPending } = useCurrentUserState();
	const query = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot(),
		enabled: Boolean(user)
	});
	const client = useQueryClient();
	const router = useRouter();
	const [name, setName] = (0, import_react.useState)("");
	const [jobTitle, setJobTitle] = (0, import_react.useState)("");
	const [department, setDepartment] = (0, import_react.useState)("Engineering");
	const [workspaceName, setWorkspaceName] = (0, import_react.useState)("PINCODE IT");
	const [setupToken, setSetupToken] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [seeded, setSeeded] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!query.data || seeded) return;
		setName(query.data.suggestedName);
		setWorkspaceName(query.data.workspaceName || "PINCODE IT");
		setSeeded(true);
	}, [query.data, seeded]);
	if (isPending || user && query.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkeletonPage, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RedirectToSignIn, {});
	if (query.data && !query.data.needsSetup) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/dashboard" });
	async function submit(event) {
		event.preventDefault();
		setBusy(true);
		try {
			await completeSetup({ data: {
				name,
				jobTitle,
				department,
				workspaceName,
				setupToken
			} });
			await client.invalidateQueries({ queryKey: ["boot"] });
			toast.success("Workspace is ready.");
			await router.navigate({ to: "/dashboard" });
		} catch (error) {
			toast.error(errText(error));
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "pin-auth grid min-h-screen place-items-center px-4 py-10 text-ink",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: submit,
			className: "w-full max-w-lg space-y-4 rounded-xl border border-line bg-surface p-6 shadow-card",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLockup, { detail: "Coding Made Simple." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-5 text-2xl font-semibold",
						children: "Set up the workspace"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "This account becomes Super Admin. No default password is created for anyone else."
					})
				] }),
				query.data?.setupMode === "locked" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					role: "alert",
					className: "rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger",
					children: "Setup is locked. The site owner must set a SETUP_TOKEN on the server before the first account can be created."
				}) : null,
				query.data?.setupMode === "token" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Setup code",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						type: "password",
						value: setupToken,
						onChange: (event) => setSetupToken(event.target.value),
						autoComplete: "off",
						placeholder: "The code set by the site owner",
						required: true
					})
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Workspace name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: workspaceName,
						onChange: (event) => setWorkspaceName(event.target.value),
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Your name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: name,
						onChange: (event) => setName(event.target.value),
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Job title",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: jobTitle,
						onChange: (event) => setJobTitle(event.target.value),
						placeholder: "Engineering lead"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Department",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: department,
						onChange: (event) => setDepartment(event.target.value),
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					disabled: busy || query.data?.setupMode === "locked",
					children: busy ? "Creating…" : "Create workspace"
				})
			]
		})
	});
}
//#endregion
export { SetupPage as component };
