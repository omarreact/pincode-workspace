import { x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as boot } from "./fns-Bs_uODrB.mjs";
import { u as SkeletonPage } from "./ui-DetE83IR.mjs";
import { n as useCurrentUserState } from "./use-current-user-DDtel6t0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CImy6uqC.js
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	const { user, isPending } = useCurrentUserState();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot(),
		enabled: Boolean(user)
	});
	if (isPending || user && session.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkeletonPage, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/login" });
	if (session.data?.needsSetup) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/setup" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/dashboard" });
}
//#endregion
export { Home as component };
