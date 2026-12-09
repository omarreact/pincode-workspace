import { n as require_jsx_runtime } from "./_libs/radix-ui__react-context+react.mjs";
import { d as Route$17 } from "./_ssr/router-BhQHMSdq.mjs";
import { n as ChatRoom } from "./_ssr/chat-Ch9txAbV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-BnCdNRa4.js
var import_jsx_runtime = require_jsx_runtime();
function Page() {
	const { id } = Route$17.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChatRoom, { id });
}
//#endregion
export { Page as component };
