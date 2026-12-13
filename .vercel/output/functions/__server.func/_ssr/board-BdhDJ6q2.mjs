import { f as require_jsx_runtime } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { g as Route$41 } from "./router-B6T6t5_3.mjs";
import { t as BoardPage } from "./work-JWsgsBF9.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/board-BdhDJ6q2.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$41.useSearch();
	const navigate = Route$41.useNavigate();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoardPage, {
		projectId: search.project,
		onProject: (project) => void navigate({ search: { project } })
	});
}
//#endregion
export { Page as component };
