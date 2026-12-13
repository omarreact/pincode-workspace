import { f as require_jsx_runtime } from "./_libs/@radix-ui/react-avatar+[...].mjs";
import { n as Route$8 } from "./_ssr/router-B6T6t5_3.mjs";
import { r as PersonPage } from "./_ssr/people-DPS_xXDr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-BPahgYL1.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const { id } = Route$8.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PersonPage, { id });
}
//#endregion
export { Page as component };
