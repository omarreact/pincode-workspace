import { o as __toESM } from "../_runtime.mjs";
import { t as __exportAll } from "./rolldown-runtime-D7D4PA-g.mjs";
import { L as string, N as number, P as object, R as union, j as literal } from "../_libs/@better-auth/core+[...].mjs";
import { n as auth } from "./server-PE539_Z7.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { T as useRouter, _ as lazyRouteComponent, b as Link, d as Scripts, f as HeadContent, g as Outlet, h as createRouter, v as createFileRoute, y as createRootRoute } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as TriangleAlert } from "../_libs/lucide-react.mjs";
import { r as QueryClientProvider } from "../_libs/tanstack__react-query.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
import { t as Toaster } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-B6T6t5_3.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FALLBACK_MESSAGE = "An unexpected error occurred. Try reloading the page.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "pin-auth flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center text-ink",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-danger",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Something went wrong"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-muted",
				children: errorMessage(error)
			})
		]
	});
}
/**
* Path-based preview hosts serve the dev server under `/{port_id}/` and strip
* that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
* prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
* client routing and generated links aligned with the public URL.
*/
var PATH_BASED_PREVIEW_HOSTS = /* @__PURE__ */ new Set([
	"preview.grok.genai.mil",
	"preview.grok.mil",
	"preview.grokgsac.com"
]);
var PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;
function previewPathPrefix(hostname, pathname) {
	if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return void 0;
	return PORT_ID_PREFIX.exec(pathname)?.[0];
}
function prefixRewrite(prefix) {
	return {
		input: ({ url }) => {
			if (url.pathname === prefix) url.pathname = "/";
			else if (url.pathname.startsWith(`${prefix}/`)) url.pathname = url.pathname.slice(prefix.length);
			return url;
		},
		output: ({ url }) => {
			url.pathname = `${prefix}${url.pathname}`;
			return url;
		}
	};
}
function previewPathRewrite() {
	if (typeof window === "undefined") return void 0;
	const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
	return prefix ? prefixRewrite(prefix) : void 0;
}
/** Official PINCODE IT mark. File is the public site asset, not a redraw. */
function BrandMark({ className = "size-7" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: "/brand/pincode-mark.svg",
		alt: "",
		width: 28,
		height: 28,
		className: `${className} shrink-0`
	});
}
function BrandLockup({ detail = "Team Workspace" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "flex min-w-0 items-center gap-2.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandMark, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pin-wordmark block text-ink",
				children: "PINCODE IT"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 block truncate text-xs text-muted",
				children: detail
			})]
		})]
	});
}
function NotFound() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "pin-auth grid min-h-screen place-items-center px-6 text-ink",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mb-6 flex justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLockup, { detail: "Team Workspace" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold tracking-brand text-accent",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 text-2xl font-semibold",
					children: "That page is not in the workspace"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "The address does not match a project, task, file, or conversation."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/dashboard",
					className: "pin-btn-primary mt-5 inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold",
					children: "Back to overview"
				})
			]
		})
	});
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
var styles_default = "/assets/styles-BhV__HD6.css";
var queryClient = new QueryClient({ defaultOptions: { queries: {
	retry: 1,
	refetchOnWindowFocus: false,
	staleTime: 3e3
} } });
var Route$48 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "PINCODE IT Team Workspace" },
			{
				name: "theme-color",
				content: "#f5f5f7"
			},
			{
				name: "robots",
				content: "noindex, nofollow, noarchive, nosnippet, noimageindex"
			},
			{
				name: "googlebot",
				content: "noindex, nofollow"
			}
		],
		links: [
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/__grok/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/__grok/icon-180.png"
			}
		]
	}),
	component: Root
});
function Root() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("head", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("script", { dangerouslySetInnerHTML: { __html: `try{if(localStorage.getItem("pin-theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}` } }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QueryClientProvider, {
				client: queryClient,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AuthProvider, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
					richColors: true,
					position: "top-right"
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	});
}
var $$splitComponentImporter$39 = () => import("./routes-DagiBFXF.mjs");
var Route$47 = createFileRoute("/")({ component: lazyRouteComponent($$splitComponentImporter$39, "component") });
var $$splitComponentImporter$38 = () => import("../_ws-DnOpyl9g.mjs");
var Route$46 = createFileRoute("/_ws")({ component: lazyRouteComponent($$splitComponentImporter$38, "component") });
var $$splitComponentImporter$37 = () => import("./login-Cxgnk4Q5.mjs");
var Route$45 = createFileRoute("/login")({ component: lazyRouteComponent($$splitComponentImporter$37, "component") });
/** 1–4 score plus a label. Sign-up requires 12+ characters. */
var $$splitComponentImporter$36 = () => import("./reset-CNV9EL3T.mjs");
var Route$44 = createFileRoute("/reset")({
	validateSearch: (search) => ({ token: typeof search.token === "string" ? search.token : "" }),
	component: lazyRouteComponent($$splitComponentImporter$36, "component")
});
var $$splitComponentImporter$35 = () => import("./setup-C4dIiKdL.mjs");
var Route$43 = createFileRoute("/setup")({ component: lazyRouteComponent($$splitComponentImporter$35, "component") });
var $$splitComponentImporter$34 = () => import("./activity-BNMgYu1T.mjs");
var Route$42 = createFileRoute("/_ws/activity")({ component: lazyRouteComponent($$splitComponentImporter$34, "component") });
var $$splitComponentImporter$33 = () => import("./board-BdhDJ6q2.mjs");
var Route$41 = createFileRoute("/_ws/board")({
	validateSearch: (search) => ({ project: typeof search.project === "string" ? search.project : void 0 }),
	component: lazyRouteComponent($$splitComponentImporter$33, "component")
});
var $$splitComponentImporter$32 = () => import("./calendar-2vtxnd9k.mjs");
var Route$40 = createFileRoute("/_ws/calendar")({ component: lazyRouteComponent($$splitComponentImporter$32, "component") });
var $$splitComponentImporter$31 = () => import("./dashboard-CqzEim_1.mjs");
var Route$39 = createFileRoute("/_ws/dashboard")({
	validateSearch: (search) => ({
		scope: search.scope === "mine" ? "mine" : void 0,
		project: typeof search.project === "string" ? search.project : void 0,
		member: typeof search.member === "string" ? search.member : void 0,
		status: typeof search.status === "string" ? search.status : void 0,
		from: typeof search.from === "string" ? search.from : void 0,
		to: typeof search.to === "string" ? search.to : void 0
	}),
	component: lazyRouteComponent($$splitComponentImporter$31, "component")
});
var $$splitComponentImporter$30 = () => import("./github-Gizg-vsZ.mjs");
var Route$38 = createFileRoute("/_ws/github")({ component: lazyRouteComponent($$splitComponentImporter$30, "component") });
var $$splitComponentImporter$29 = () => import("./help-BgLVW_l9.mjs");
var Route$37 = createFileRoute("/_ws/help")({ component: lazyRouteComponent($$splitComponentImporter$29, "component") });
var $$splitComponentImporter$28 = () => import("./milestones-DQAa0YYC.mjs");
var Route$36 = createFileRoute("/_ws/milestones")({ component: lazyRouteComponent($$splitComponentImporter$28, "component") });
var $$splitComponentImporter$27 = () => import("./nearby-BiQvWFwY.mjs");
var Route$35 = createFileRoute("/_ws/nearby")({ component: lazyRouteComponent($$splitComponentImporter$27, "component") });
var $$splitComponentImporter$26 = () => import("./notepad-Dl0xcckN.mjs");
var Route$34 = createFileRoute("/_ws/notepad")({ component: lazyRouteComponent($$splitComponentImporter$26, "component") });
var $$splitComponentImporter$25 = () => import("./notifications-BVZLqwJ8.mjs");
var Route$33 = createFileRoute("/_ws/notifications")({ component: lazyRouteComponent($$splitComponentImporter$25, "component") });
var $$splitComponentImporter$24 = () => import("./profile-BTrG0Eff.mjs");
var Route$32 = createFileRoute("/_ws/profile")({ component: lazyRouteComponent($$splitComponentImporter$24, "component") });
var $$splitComponentImporter$23 = () => import("./reports-D8KT-rCx.mjs");
var Route$31 = createFileRoute("/_ws/reports")({ component: lazyRouteComponent($$splitComponentImporter$23, "component") });
var $$splitComponentImporter$22 = () => import("./roadmap-koG5rX30.mjs");
var Route$30 = createFileRoute("/_ws/roadmap")({ component: lazyRouteComponent($$splitComponentImporter$22, "component") });
var $$splitComponentImporter$21 = () => import("./search-BZA_rdl0.mjs");
var Route$29 = createFileRoute("/_ws/search")({
	validateSearch: (s) => ({ q: typeof s.q === "string" ? s.q : "" }),
	component: lazyRouteComponent($$splitComponentImporter$21, "component")
});
var $$splitComponentImporter$20 = () => import("./tasks-0ZdkwjAe.mjs");
var Route$28 = createFileRoute("/_ws/tasks")({
	validateSearch: (search) => ({
		kind: typeof search.kind === "string" ? search.kind : void 0,
		project: typeof search.project === "string" ? search.project : void 0,
		status: typeof search.status === "string" ? search.status : void 0,
		priority: typeof search.priority === "string" ? search.priority : void 0,
		mine: search.mine === "1" ? "1" : void 0,
		q: typeof search.q === "string" ? search.q : void 0,
		task: typeof search.task === "string" ? search.task : void 0
	}),
	component: lazyRouteComponent($$splitComponentImporter$20, "component")
});
var $$splitComponentImporter$19 = () => import("./time-CVdBHQuf.mjs");
var Route$27 = createFileRoute("/_ws/time")({ component: lazyRouteComponent($$splitComponentImporter$19, "component") });
var $$splitComponentImporter$18 = () => import("./admin-jPzJjRRx.mjs");
var Route$26 = createFileRoute("/_ws/admin/")({ component: lazyRouteComponent($$splitComponentImporter$18, "component") });
var $$splitComponentImporter$17 = () => import("./backups-CMHXudVO.mjs");
var Route$25 = createFileRoute("/_ws/admin/backups")({ component: lazyRouteComponent($$splitComponentImporter$17, "component") });
var $$splitComponentImporter$16 = () => import("./health-jY3gtQ3V.mjs");
var Route$24 = createFileRoute("/_ws/admin/health")({ component: lazyRouteComponent($$splitComponentImporter$16, "component") });
var $$splitComponentImporter$15 = () => import("./roles-DNgPn9w6.mjs");
var Route$23 = createFileRoute("/_ws/admin/roles")({ component: lazyRouteComponent($$splitComponentImporter$15, "component") });
var $$splitComponentImporter$14 = () => import("./security-7YEt4FJw.mjs");
var Route$22 = createFileRoute("/_ws/admin/security")({ component: lazyRouteComponent($$splitComponentImporter$14, "component") });
var $$splitComponentImporter$13 = () => import("./settings-C-AIRyVk.mjs");
var Route$21 = createFileRoute("/_ws/admin/settings")({ component: lazyRouteComponent($$splitComponentImporter$13, "component") });
var $$splitComponentImporter$12 = () => import("./storage-DCuteMkn.mjs");
var Route$20 = createFileRoute("/_ws/admin/storage")({ component: lazyRouteComponent($$splitComponentImporter$12, "component") });
var $$splitComponentImporter$11 = () => import("./users-YoxWDJvY.mjs");
var Route$19 = createFileRoute("/_ws/admin/users")({ component: lazyRouteComponent($$splitComponentImporter$11, "component") });
var $$splitComponentImporter$10 = () => import("./chat-cz3bzk0r.mjs");
var Route$18 = createFileRoute("/_ws/chat/")({
	validateSearch: (search) => ({ scope: typeof search.scope === "string" ? search.scope : void 0 }),
	component: lazyRouteComponent($$splitComponentImporter$10, "component")
});
var $$splitComponentImporter$9 = () => import("../_id-d_DZw4ru.mjs");
var Route$17 = createFileRoute("/_ws/chat/$id")({ component: lazyRouteComponent($$splitComponentImporter$9, "component") });
var $$splitComponentImporter$8 = () => import("./files-pFypo4gx.mjs");
var Route$16 = createFileRoute("/_ws/files/")({
	validateSearch: (search) => ({
		view: typeof search.view === "string" ? search.view : void 0,
		folder: typeof search.folder === "string" ? search.folder : void 0,
		project: typeof search.project === "string" ? search.project : void 0
	}),
	component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
var $$splitComponentImporter$7 = () => import("../_id-Bg3mibwC.mjs");
var Route$15 = createFileRoute("/_ws/files/$id")({ component: lazyRouteComponent($$splitComponentImporter$7, "component") });
var $$splitComponentImporter$6 = () => import("./knowledge-BkueuS1n.mjs");
var Route$14 = createFileRoute("/_ws/knowledge/")({
	validateSearch: (search) => ({
		category: typeof search.category === "string" ? search.category : void 0,
		project: typeof search.project === "string" ? search.project : void 0,
		q: typeof search.q === "string" ? search.q : void 0
	}),
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
var $$splitComponentImporter$5 = () => import("../_id-Do5AUSGQ.mjs");
var Route$13 = createFileRoute("/_ws/knowledge/$id")({ component: lazyRouteComponent($$splitComponentImporter$5, "component") });
var $$splitComponentImporter$4 = () => import("./projects-ChfTQwHn.mjs");
var Route$12 = createFileRoute("/_ws/projects/")({
	validateSearch: (search) => ({
		status: typeof search.status === "string" ? search.status : void 0,
		view: typeof search.view === "string" ? search.view : void 0
	}),
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("../_id-v6uRc8Ed.mjs");
var Route$11 = createFileRoute("/_ws/projects/$id")({
	validateSearch: (search) => ({
		tab: typeof search.tab === "string" ? search.tab : void 0,
		task: typeof search.task === "string" ? search.task : void 0
	}),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("../_token-r37AlbQ5.mjs");
var Route$10 = createFileRoute("/_ws/s/$token")({ component: lazyRouteComponent($$splitComponentImporter$2, "component") });
var $$splitComponentImporter$1 = () => import("./team-CLxnV4lz.mjs");
var Route$9 = createFileRoute("/_ws/team/")({
	validateSearch: (search) => ({ tab: typeof search.tab === "string" ? search.tab : void 0 }),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("../_id-BPahgYL1.mjs");
var Route$8 = createFileRoute("/_ws/team/$id")({ component: lazyRouteComponent($$splitComponentImporter, "component") });
var Route$7 = createFileRoute("/api/auth/$")({ server: { handlers: {
	GET: ({ request }) => auth.handler(request),
	POST: ({ request }) => auth.handler(request)
} } });
var Route$6 = createFileRoute("/api/chat/stream")({ server: { handlers: { GET: async ({ request }) => {
	try {
		const { userFromRequest } = await import("./files-http.server-C-N7DLgX.mjs");
		const { syncChannel } = await import("./comms.server-BGPx_oMQ.mjs");
		const userId = await userFromRequest(request);
		const channelId = new URL(request.url).searchParams.get("channelId") ?? "";
		let after = new URL(request.url).searchParams.get("after") ?? "";
		let fingerprint = "";
		const encoder = new TextEncoder();
		let timer;
		const stream = new ReadableStream({
			start(controller) {
				const send = (event) => {
					controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
				};
				const tick = async () => {
					try {
						const sync = await syncChannel(userId, channelId, after);
						if (sync.messages.length || sync.fingerprint !== fingerprint) {
							after = sync.serverTime;
							fingerprint = sync.fingerprint;
							send({
								type: "sync",
								...sync
							});
						} else send({
							type: "ping",
							serverTime: sync.serverTime
						});
					} catch (error) {
						send({
							type: "error",
							message: error instanceof Error ? error.message : "Chat sync failed."
						});
						clearInterval(timer);
						controller.close();
					}
				};
				tick();
				timer = setInterval(() => void tick(), 2e3);
				request.signal.addEventListener("abort", () => {
					clearInterval(timer);
					try {
						controller.close();
					} catch {}
				});
			},
			cancel() {
				clearInterval(timer);
			}
		});
		return new Response(stream, { headers: {
			"content-type": "text/event-stream",
			"cache-control": "no-cache, no-transform",
			connection: "keep-alive"
		} });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Chat stream failed.";
		const status = message === "Unauthorized" ? 401 : 400;
		return Response.json({ error: message }, { status });
	}
} } } });
var Route$5 = createFileRoute("/api/files/cancel")({ server: { handlers: { POST: async ({ request }) => {
	try {
		const { handleUploadCancel } = await import("./files-http.server-C-N7DLgX.mjs");
		return await handleUploadCancel(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Cancel failed.";
		const status = message === "Unauthorized" ? 401 : 400;
		return Response.json({ error: message }, { status });
	}
} } } });
var Route$4 = createFileRoute("/api/files/chunk")({ server: { handlers: { PUT: async ({ request }) => {
	try {
		const { handleUploadChunk } = await import("./files-http.server-C-N7DLgX.mjs");
		return await handleUploadChunk(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Upload failed.";
		const status = message === "Unauthorized" ? 401 : 400;
		return Response.json({ error: message }, { status });
	}
} } } });
var Route$3 = createFileRoute("/api/files/complete")({ server: { handlers: { POST: async ({ request }) => {
	try {
		const { handleUploadComplete } = await import("./files-http.server-C-N7DLgX.mjs");
		return await handleUploadComplete(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Upload failed.";
		const status = message === "Unauthorized" ? 401 : 400;
		return Response.json({ error: message }, { status });
	}
} } } });
var Route$2 = createFileRoute("/api/files/content")({ server: { handlers: { GET: async ({ request }) => {
	try {
		const { handleDownload } = await import("./files-http.server-C-N7DLgX.mjs");
		return await handleDownload(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Download failed.";
		const status = message === "Unauthorized" ? 401 : 400;
		return Response.json({ error: message }, { status });
	}
} } } });
var Route$1 = createFileRoute("/api/files/upload")({ server: { handlers: { POST: async ({ request }) => {
	try {
		const { handleUploadInit } = await import("./files-http.server-C-N7DLgX.mjs");
		return await handleUploadInit(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Upload failed.";
		const status = message === "Unauthorized" ? 401 : 400;
		return Response.json({ error: message }, { status });
	}
} } } });
var Route = createFileRoute("/api/github/webhook")({ server: { handlers: { POST: async ({ request }) => {
	const { handleGithubWebhook } = await import("./admin.server-D7XBPlEj.mjs");
	return handleGithubWebhook(request);
} } } });
var IndexRoute = Route$47.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$48
});
var WsRoute = Route$46.update({
	id: "/_ws",
	getParentRoute: () => Route$48
});
var LoginRoute = Route$45.update({
	id: "/login",
	path: "/login",
	getParentRoute: () => Route$48
});
var ResetRoute = Route$44.update({
	id: "/reset",
	path: "/reset",
	getParentRoute: () => Route$48
});
var SetupRoute = Route$43.update({
	id: "/setup",
	path: "/setup",
	getParentRoute: () => Route$48
});
var WsActivityRoute = Route$42.update({
	id: "/activity",
	path: "/activity",
	getParentRoute: () => WsRoute
});
var WsBoardRoute = Route$41.update({
	id: "/board",
	path: "/board",
	getParentRoute: () => WsRoute
});
var WsCalendarRoute = Route$40.update({
	id: "/calendar",
	path: "/calendar",
	getParentRoute: () => WsRoute
});
var WsDashboardRoute = Route$39.update({
	id: "/dashboard",
	path: "/dashboard",
	getParentRoute: () => WsRoute
});
var WsGithubRoute = Route$38.update({
	id: "/github",
	path: "/github",
	getParentRoute: () => WsRoute
});
var WsHelpRoute = Route$37.update({
	id: "/help",
	path: "/help",
	getParentRoute: () => WsRoute
});
var WsMilestonesRoute = Route$36.update({
	id: "/milestones",
	path: "/milestones",
	getParentRoute: () => WsRoute
});
var WsNearbyRoute = Route$35.update({
	id: "/nearby",
	path: "/nearby",
	getParentRoute: () => WsRoute
});
var WsNotepadRoute = Route$34.update({
	id: "/notepad",
	path: "/notepad",
	getParentRoute: () => WsRoute
});
var WsNotificationsRoute = Route$33.update({
	id: "/notifications",
	path: "/notifications",
	getParentRoute: () => WsRoute
});
var WsProfileRoute = Route$32.update({
	id: "/profile",
	path: "/profile",
	getParentRoute: () => WsRoute
});
var WsReportsRoute = Route$31.update({
	id: "/reports",
	path: "/reports",
	getParentRoute: () => WsRoute
});
var WsRoadmapRoute = Route$30.update({
	id: "/roadmap",
	path: "/roadmap",
	getParentRoute: () => WsRoute
});
var WsSearchRoute = Route$29.update({
	id: "/search",
	path: "/search",
	getParentRoute: () => WsRoute
});
var WsTasksRoute = Route$28.update({
	id: "/tasks",
	path: "/tasks",
	getParentRoute: () => WsRoute
});
var WsTimeRoute = Route$27.update({
	id: "/time",
	path: "/time",
	getParentRoute: () => WsRoute
});
var WsAdminIndexRoute = Route$26.update({
	id: "/admin/",
	path: "/admin/",
	getParentRoute: () => WsRoute
});
var WsAdminBackupsRoute = Route$25.update({
	id: "/admin/backups",
	path: "/admin/backups",
	getParentRoute: () => WsRoute
});
var WsAdminHealthRoute = Route$24.update({
	id: "/admin/health",
	path: "/admin/health",
	getParentRoute: () => WsRoute
});
var WsAdminRolesRoute = Route$23.update({
	id: "/admin/roles",
	path: "/admin/roles",
	getParentRoute: () => WsRoute
});
var WsAdminSecurityRoute = Route$22.update({
	id: "/admin/security",
	path: "/admin/security",
	getParentRoute: () => WsRoute
});
var WsAdminSettingsRoute = Route$21.update({
	id: "/admin/settings",
	path: "/admin/settings",
	getParentRoute: () => WsRoute
});
var WsAdminStorageRoute = Route$20.update({
	id: "/admin/storage",
	path: "/admin/storage",
	getParentRoute: () => WsRoute
});
var WsAdminUsersRoute = Route$19.update({
	id: "/admin/users",
	path: "/admin/users",
	getParentRoute: () => WsRoute
});
var WsChatIndexRoute = Route$18.update({
	id: "/chat/",
	path: "/chat/",
	getParentRoute: () => WsRoute
});
var WsChatIdRoute = Route$17.update({
	id: "/chat/$id",
	path: "/chat/$id",
	getParentRoute: () => WsRoute
});
var WsFilesIndexRoute = Route$16.update({
	id: "/files/",
	path: "/files/",
	getParentRoute: () => WsRoute
});
var WsFilesIdRoute = Route$15.update({
	id: "/files/$id",
	path: "/files/$id",
	getParentRoute: () => WsRoute
});
var WsKnowledgeIndexRoute = Route$14.update({
	id: "/knowledge/",
	path: "/knowledge/",
	getParentRoute: () => WsRoute
});
var WsKnowledgeIdRoute = Route$13.update({
	id: "/knowledge/$id",
	path: "/knowledge/$id",
	getParentRoute: () => WsRoute
});
var WsProjectsIndexRoute = Route$12.update({
	id: "/projects/",
	path: "/projects/",
	getParentRoute: () => WsRoute
});
var WsProjectsIdRoute = Route$11.update({
	id: "/projects/$id",
	path: "/projects/$id",
	getParentRoute: () => WsRoute
});
var WsSTokenRoute = Route$10.update({
	id: "/s/$token",
	path: "/s/$token",
	getParentRoute: () => WsRoute
});
var WsTeamIndexRoute = Route$9.update({
	id: "/team/",
	path: "/team/",
	getParentRoute: () => WsRoute
});
var WsTeamIdRoute = Route$8.update({
	id: "/team/$id",
	path: "/team/$id",
	getParentRoute: () => WsRoute
});
var ApiAuthSplatRoute = Route$7.update({
	id: "/api/auth/$",
	path: "/api/auth/$",
	getParentRoute: () => Route$48
});
var ApiChatStreamRoute = Route$6.update({
	id: "/api/chat/stream",
	path: "/api/chat/stream",
	getParentRoute: () => Route$48
});
var ApiFilesCancelRoute = Route$5.update({
	id: "/api/files/cancel",
	path: "/api/files/cancel",
	getParentRoute: () => Route$48
});
var ApiFilesChunkRoute = Route$4.update({
	id: "/api/files/chunk",
	path: "/api/files/chunk",
	getParentRoute: () => Route$48
});
var ApiFilesCompleteRoute = Route$3.update({
	id: "/api/files/complete",
	path: "/api/files/complete",
	getParentRoute: () => Route$48
});
var ApiFilesContentRoute = Route$2.update({
	id: "/api/files/content",
	path: "/api/files/content",
	getParentRoute: () => Route$48
});
var ApiFilesUploadRoute = Route$1.update({
	id: "/api/files/upload",
	path: "/api/files/upload",
	getParentRoute: () => Route$48
});
var ApiGithubWebhookRoute = Route.update({
	id: "/api/github/webhook",
	path: "/api/github/webhook",
	getParentRoute: () => Route$48
});
var WsRouteChildren = {
	WsActivityRoute,
	WsBoardRoute,
	WsCalendarRoute,
	WsDashboardRoute,
	WsGithubRoute,
	WsHelpRoute,
	WsMilestonesRoute,
	WsNearbyRoute,
	WsNotepadRoute,
	WsNotificationsRoute,
	WsProfileRoute,
	WsReportsRoute,
	WsRoadmapRoute,
	WsSearchRoute,
	WsTasksRoute,
	WsTimeRoute,
	WsAdminBackupsRoute,
	WsAdminHealthRoute,
	WsAdminRolesRoute,
	WsAdminSecurityRoute,
	WsAdminSettingsRoute,
	WsAdminStorageRoute,
	WsAdminUsersRoute,
	WsChatIdRoute,
	WsFilesIdRoute,
	WsKnowledgeIdRoute,
	WsProjectsIdRoute,
	WsSTokenRoute,
	WsTeamIdRoute,
	WsAdminIndexRoute,
	WsChatIndexRoute,
	WsFilesIndexRoute,
	WsKnowledgeIndexRoute,
	WsProjectsIndexRoute,
	WsTeamIndexRoute
};
var rootRouteChildren = {
	IndexRoute,
	WsRoute: WsRoute._addFileChildren(WsRouteChildren),
	LoginRoute,
	ResetRoute,
	SetupRoute,
	ApiAuthSplatRoute,
	ApiChatStreamRoute,
	ApiFilesCancelRoute,
	ApiFilesChunkRoute,
	ApiFilesCompleteRoute,
	ApiFilesContentRoute,
	ApiFilesUploadRoute,
	ApiGithubWebhookRoute
};
var routeTree = Route$48._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function getRouter() {
	return createRouter({
		routeTree,
		rewrite: previewPathRewrite(),
		defaultErrorComponent: AppErrorComponent,
		defaultNotFoundComponent: NotFound,
		scrollRestoration: true
	});
}
//#endregion
export { Route$44 as _, Route$11 as a, Route$14 as c, Route$17 as d, Route$18 as f, Route$41 as g, Route$39 as h, Route$10 as i, Route$15 as l, Route$29 as m, Route$8 as n, Route$12 as o, Route$28 as p, Route$9 as r, Route$13 as s, router_exports as t, Route$16 as u, BrandLockup as v };
