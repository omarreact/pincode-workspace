import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { h as Route$36 } from "./router-BhQHMSdq.mjs";
import { t as BoardPage } from "./work-D2IFlrr1.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/board-4Z2qItFY.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$36.useSearch();
	const navigate = Route$36.useNavigate();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoardPage, {
		projectId: search.project,
		onProject: (project) => void navigate({ search: { project } })
	});
}
//#endregion
export { Page as component };
