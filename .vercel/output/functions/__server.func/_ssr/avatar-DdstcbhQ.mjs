import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, n as AvatarFallback$1, p as require_react, r as AvatarImage$1, t as Avatar$1 } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { f as cn } from "./ui-BVP0V5YP.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/avatar-DdstcbhQ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Avatar = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar$1, {
	ref,
	className: cn("relative flex size-10 shrink-0 overflow-hidden rounded-full", className),
	...props
}));
Avatar.displayName = "Avatar";
var AvatarImage = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage$1, {
	ref,
	className: cn("aspect-square size-full object-cover", className),
	...props
}));
AvatarImage.displayName = "AvatarImage";
var AvatarFallback = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback$1, {
	ref,
	className: cn("flex size-full items-center justify-center rounded-full bg-accent-soft font-semibold text-accent-ink", className),
	...props
}));
AvatarFallback.displayName = "AvatarFallback";
//#endregion
export { AvatarFallback as n, AvatarImage as r, Avatar as t };
