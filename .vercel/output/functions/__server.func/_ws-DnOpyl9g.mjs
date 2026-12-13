import { f as require_jsx_runtime } from "./_libs/@radix-ui/react-avatar+[...].mjs";
import { x as Navigate } from "./_libs/@tanstack/react-router+[...].mjs";
import { n as useQuery } from "./_libs/tanstack__react-query.mjs";
import { u as SkeletonPage } from "./_ssr/ui-BVP0V5YP.mjs";
import { n as boot } from "./_ssr/fns-B5jrXEDL.mjs";
import { n as useCurrentUserState } from "./_ssr/use-current-user-BD5_jwgc.mjs";
import { t as RedirectToSignIn } from "./_ssr/gates-BRxiPuKS.mjs";
import { n as WorkspaceFrame } from "./_ssr/shell-C0M8d2Tn.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_ws-DnOpyl9g.js
var import_jsx_runtime = require_jsx_runtime();
function Layout() {
	const { user, isPending } = useCurrentUserState();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot(),
		enabled: Boolean(user)
	});
	if (isPending || user && session.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkeletonPage, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RedirectToSignIn, {});
	if (session.data?.needsSetup) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/setup" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceFrame, {});
}
//#endregion
export { Layout as component };
