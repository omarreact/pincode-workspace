import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { p as Route$28 } from "./router-BhQHMSdq.mjs";
import { o as TasksPage } from "./work-D2IFlrr1.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tasks-DLeaCSwT.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$28.useSearch();
	const navigate = Route$28.useNavigate();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TasksPage, {
		search,
		onSearch: (next) => void navigate({ search: next })
	});
}
//#endregion
export { Page as component };
