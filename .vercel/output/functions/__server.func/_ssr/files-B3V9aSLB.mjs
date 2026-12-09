import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { u as Route$16 } from "./router-BhQHMSdq.mjs";
import { n as FilesPage } from "./files-BJtuqfUc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/files-B3V9aSLB.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$16.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilesPage, {
		view: search.view,
		folder: search.folder,
		project: search.project
	});
}
//#endregion
export { Page as component };
