import { n as require_jsx_runtime } from "./_libs/radix-ui__react-context+react.mjs";
import { n as Route$8 } from "./_ssr/router-BhQHMSdq.mjs";
import { r as PersonPage } from "./_ssr/people-Bu-zhkca.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-tyj7pUli.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const { id } = Route$8.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PersonPage, { id });
}
//#endregion
export { Page as component };
