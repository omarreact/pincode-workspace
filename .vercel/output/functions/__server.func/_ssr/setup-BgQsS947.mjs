import { o as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { S as useRouter, x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { _ as BrandLockup } from "./router-BhQHMSdq.mjs";
import { h as errText } from "./format-bIM7_chS.mjs";
import { n as boot, o as completeSetup } from "./fns-Bs_uODrB.mjs";
import { a as Field, n as Button, o as Input, u as SkeletonPage } from "./ui-DetE83IR.mjs";
import { n as useCurrentUserState } from "./use-current-user-DDtel6t0.mjs";
import { t as RedirectToSignIn } from "./gates-deDJNZG0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/setup-BgQsS947.js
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
				workspaceName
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
					disabled: busy,
					children: busy ? "Creating…" : "Create workspace"
				})
			]
		})
	});
}
//#endregion
export { SetupPage as component };
