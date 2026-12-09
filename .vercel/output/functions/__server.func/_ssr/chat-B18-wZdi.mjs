import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { f as Route$18 } from "./router-BhQHMSdq.mjs";
import { t as ChatIndex } from "./chat-Ch9txAbV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/chat-B18-wZdi.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$18.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChatIndex, { scope: search.scope });
}
//#endregion
export { Page as component };
