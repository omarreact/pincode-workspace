import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as Route$9 } from "./router-BhQHMSdq.mjs";
import { i as TeamPage } from "./people-Bu-zhkca.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/team-U-dtvY3K.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const search = Route$9.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamPage, { tab: search.tab });
}
//#endregion
export { Page as component };
