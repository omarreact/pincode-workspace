import { o as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { g as Route$39 } from "./router-BhQHMSdq.mjs";
import { h as errText } from "./format-bIM7_chS.mjs";
import { a as completePasswordReset } from "./fns-Bs_uODrB.mjs";
import { a as Field, n as Button, o as Input } from "./ui-DetE83IR.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reset-Dgd2fGNM.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ResetPage() {
	const search = Route$39.useSearch();
	const [token, setToken] = (0, import_react.useState)(search.token);
	const [password, setPassword] = (0, import_react.useState)("");
	const [done, setDone] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-screen max-w-md flex-col justify-center px-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-semibold",
				children: "Set a new password"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: "Use the reset code an administrator gave you. This signs out other sessions for that account."
			}),
			done ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6 text-sm",
				children: "Password updated. You can sign in."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-6 space-y-3",
				onSubmit: async (event) => {
					event.preventDefault();
					try {
						await completePasswordReset({ data: {
							token,
							password
						} });
						setDone(true);
					} catch (error) {
						toast.error(errText(error));
					}
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Reset code",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: token,
							onChange: (event) => setToken(event.target.value),
							autoComplete: "off"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "New password",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							value: password,
							onChange: (event) => setPassword(event.target.value),
							minLength: 8,
							required: true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						children: "Update password"
					})
				]
			})
		]
	});
}
//#endregion
export { ResetPage as component };
