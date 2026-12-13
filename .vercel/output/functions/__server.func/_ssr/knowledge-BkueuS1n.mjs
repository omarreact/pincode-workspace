import { f as require_jsx_runtime } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { c as Route$14 } from "./router-B6T6t5_3.mjs";
import { n as KnowledgeIndex } from "./knowledge-DFQQbrOx.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/knowledge-BkueuS1n.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$14.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KnowledgeIndex, {
		category: search.category,
		project: search.project,
		q: search.q
	});
}
//#endregion
export { Page as component };
