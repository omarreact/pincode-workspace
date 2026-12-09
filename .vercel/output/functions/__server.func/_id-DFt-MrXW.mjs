import { n as require_jsx_runtime } from "./_libs/radix-ui__react-context+react.mjs";
import { l as Route$15 } from "./_ssr/router-BhQHMSdq.mjs";
import { t as FileDetail } from "./_ssr/files-BJtuqfUc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-DFt-MrXW.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const { id } = Route$15.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileDetail, { id });
}
//#endregion
export { Page as component };
