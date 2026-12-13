import { f as require_jsx_runtime } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { p as Route$28 } from "./router-B6T6t5_3.mjs";
import { o as TasksPage } from "./work-JWsgsBF9.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tasks-0ZdkwjAe.js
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
