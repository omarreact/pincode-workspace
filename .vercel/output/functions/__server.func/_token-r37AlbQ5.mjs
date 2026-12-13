import { f as require_jsx_runtime } from "./_libs/@radix-ui/react-avatar+[...].mjs";
import { n as useQuery } from "./_libs/tanstack__react-query.mjs";
import { i as Route$10 } from "./_ssr/router-B6T6t5_3.mjs";
import { c as Page$1, i as Empty, n as Button } from "./_ssr/ui-BVP0V5YP.mjs";
import { f as downloadBase64, h as errText } from "./_ssr/format-bIM7_chS.mjs";
import { st as openShare } from "./_ssr/fns-B5jrXEDL.mjs";
import { t as fileDownloadUrl } from "./_ssr/transfer-DSvUPtwH.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_token-r37AlbQ5.js
var import_jsx_runtime = require_jsx_runtime();
function SharePage({ token }) {
	const share = useQuery({
		queryKey: ["share", token],
		queryFn: () => openShare({ data: { token } })
	});
	if (share.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-md bg-surface-2" });
	if (share.isError || !share.data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Link unavailable",
		body: share.error ? errText(share.error) : "Not found."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page$1, {
		title: share.data.name,
		lede: "Shared inside the workspace. The link expires on the date the owner set.",
		children: share.data.content ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			onClick: () => downloadBase64(share.data.name, share.data.mime, share.data.content),
			children: "Download"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
			className: "pin-btn-primary inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold",
			href: fileDownloadUrl(share.data.fileId),
			children: "Download"
		})
	});
}
function Page() {
	const { token } = Route$10.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SharePage, { token });
}
//#endregion
export { Page as component };
