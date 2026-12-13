import { o as __toESM } from "../_runtime.mjs";
import { t as GROK_PROVIDERS } from "./server-PE539_Z7.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { T as useRouter, x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { F as Mail, L as Lock, R as LoaderCircle, ft as Check, i as User, nt as EyeOff, tt as Eye, ut as CircleAlert, xt as ArrowRight } from "../_libs/lucide-react.mjs";
import { v as BrandLockup } from "./router-B6T6t5_3.mjs";
import { f as cn } from "./ui-BVP0V5YP.mjs";
import { h as errText } from "./format-bIM7_chS.mjs";
import { a as signIn, i as setTurnstileToken, o as signInWithGithub, t as authClient } from "./client-fHLF5Gb3.mjs";
import { n as useCurrentUserState } from "./use-current-user-BD5_jwgc.mjs";
import "./gates-BRxiPuKS.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/login-Cxgnk4Q5.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function GithubIcon({ className = "size-4" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 16 16",
		className,
		fill: "currentColor",
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" })
	});
}
function GoogleIcon({ className = "size-4" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 24 24",
		className,
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#4285F4",
				d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#34A853",
				d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#FBBC05",
				d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#EA4335",
				d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
			})
		]
	});
}
function XIcon({ className = "size-4" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 24 24",
		className,
		fill: "currentColor",
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" })
	});
}
/** Cloudflare Turnstile widget. Reports a one-time token (or null when it expires or fails). */
var Turnstile = (0, import_react.forwardRef)(function Turnstile({ onToken }, ref) {
	(0, import_react.useRef)(null);
	const widget = (0, import_react.useRef)(null);
	const cb = (0, import_react.useRef)(onToken);
	cb.current = onToken;
	(0, import_react.useImperativeHandle)(ref, () => ({ reset: () => {
		cb.current(null);
		if (widget.current) window.turnstile?.reset(widget.current);
	} }));
	(0, import_react.useEffect)(() => {}, []);
	return null;
});
var EMAIL_KEY = "pincode.login.email";
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function providerIcon(idp) {
	if (idp === "google") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoogleIcon, {});
	if (idp === "twitter") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(XIcon, {});
	return null;
}
function readStoredEmail() {
	try {
		return window.localStorage.getItem(EMAIL_KEY) ?? "";
	} catch {
		return "";
	}
}
function storeEmail(value) {
	try {
		if (value) window.localStorage.setItem(EMAIL_KEY, value);
		else window.localStorage.removeItem(EMAIL_KEY);
	} catch {}
}
/** 1–4 score plus a label. Sign-up requires 12+ characters. */
function passwordStrength(pw) {
	if (pw.length === 0) return {
		score: 0,
		label: ""
	};
	if (pw.length < 12) return {
		score: 1,
		label: `Too short — ${12 - pw.length} more to go`
	};
	let score = 2;
	if (/[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw)) score++;
	if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 16) score++;
	return {
		score,
		label: [
			"",
			"",
			"Okay",
			"Good",
			"Strong"
		][score]
	};
}
function friendlyError(error, mode) {
	switch (error.code) {
		case "INVALID_EMAIL_OR_PASSWORD": return "That email and password don’t match. Check them and try again.";
		case "USER_ALREADY_EXISTS":
		case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL": return "An account with this email already exists — try signing in instead.";
		case "PASSWORD_TOO_SHORT": return "Use at least 12 characters for your password.";
		case "PASSWORD_TOO_LONG": return "That password is too long (128 characters maximum).";
		case "TOO_MANY_REQUESTS": return "Too many attempts. Please wait a few minutes and try again.";
		case "EMAIL_NOT_VERIFIED": return "Please verify your email first.";
		default: return error.message ?? (mode === "up" ? "Could not create the account." : "Sign-in failed.");
	}
}
function LoginPage() {
	const { user, isPending } = useCurrentUserState();
	const router = useRouter();
	const [mode, setMode] = (0, import_react.useState)("in");
	const [name, setName] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [showPw, setShowPw] = (0, import_react.useState)(false);
	const [remember, setRemember] = (0, import_react.useState)(true);
	const [capsLock, setCapsLock] = (0, import_react.useState)(false);
	const [touched, setTouched] = (0, import_react.useState)({});
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [provider, setProvider] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [shake, setShake] = (0, import_react.useState)(0);
	const [done, setDone] = (0, import_react.useState)(false);
	const [captcha, setCaptcha] = (0, import_react.useState)(null);
	const captchaRef = (0, import_react.useRef)(null);
	const emailRef = (0, import_react.useRef)(null);
	const cardRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const saved = readStoredEmail();
		if (saved) setEmail(saved);
	}, []);
	const emailOk = EMAIL_RE.test(email.trim());
	const pwOk = mode === "in" ? password.length > 0 : password.length >= 12;
	const nameOk = name.trim().length >= 2;
	const strength = (0, import_react.useMemo)(() => passwordStrength(password), [password]);
	const formValid = emailOk && pwOk && (mode === "in" || nameOk);
	const working = busy || provider !== null || done;
	function onCaptcha(token) {
		setCaptcha(token);
		setTurnstileToken(token);
	}
	if (isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "pin-auth grid min-h-screen place-items-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "pin-rise",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLockup, { detail: "Coding Made Simple." })
		})
	});
	if (user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/dashboard" });
	function fail(message) {
		captchaRef.current?.reset();
		setError(message);
		setShake((n) => n + 1);
	}
	function switchMode(next) {
		if (next === mode || working) return;
		setMode(next);
		setError(null);
		setTouched({});
	}
	function onPointerMove(event) {
		const el = cardRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
		el.style.setProperty("--my", `${event.clientY - rect.top}px`);
	}
	async function submit(event) {
		event.preventDefault();
		setError(null);
		setTouched({
			email: true,
			password: true,
			name: true
		});
		if (!formValid) {
			fail(!emailOk ? "Enter a valid work email." : !pwOk ? mode === "in" ? "Enter your password." : "Use at least 12 characters for your password." : "Enter your name.");
			return;
		}
		setBusy(true);
		try {
			const result = mode === "up" ? await authClient.signUp.email({
				name: name.trim(),
				email: email.trim(),
				password,
				callbackURL: "/"
			}) : await authClient.signIn.email({
				email: email.trim(),
				password,
				callbackURL: "/"
			});
			if (result.error) {
				fail(friendlyError(result.error.status === 429 ? { code: "TOO_MANY_REQUESTS" } : result.error, mode));
				return;
			}
			storeEmail(remember ? email.trim() : null);
			setDone(true);
			await router.invalidate();
			await router.navigate({ to: "/" });
		} catch (err) {
			fail(errText(err));
		} finally {
			setBusy(false);
		}
	}
	async function social(id, run) {
		setError(null);
		setProvider(id);
		try {
			await run();
		} catch (err) {
			const message = errText(err);
			fail(id === "github" && /provider|not found|configured/i.test(message) ? "GitHub sign-in isn’t switched on for this workspace yet. Ask an administrator." : message);
			setProvider(null);
		}
	}
	const fieldClass = (invalid, valid) => cn("h-11 w-full rounded-lg border bg-surface pl-10 pr-10 text-sm text-ink outline-none transition-all duration-200", "placeholder:text-muted/60 focus:ring-4", invalid ? "border-danger focus:border-danger focus:ring-danger-soft" : valid ? "border-accent/60 focus:border-accent focus:ring-accent-soft" : "border-line focus:border-accent focus:ring-accent-soft");
	const showEmailErr = touched.email && !emailOk;
	const showPwErr = touched.password && !pwOk;
	const showNameErr = mode === "up" && touched.name && !nameOk;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "pin-auth grid min-h-screen place-items-center px-4 py-10 text-ink",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			ref: cardRef,
			onPointerMove,
			className: "pin-card pin-rise relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pin-card-glow",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLockup, { detail: "Coding Made Simple." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-6 text-2xl font-semibold tracking-tight",
						children: mode === "in" ? "Welcome back" : "Create your account"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: mode === "in" ? "Sign in to the PINCODE IT Team Workspace." : "Join the team workspace in under a minute."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "tablist",
						"aria-label": "Sign in or create account",
						className: "relative mt-5 grid grid-cols-2 rounded-full bg-surface-2 p-1 text-sm font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							className: "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-sm transition-transform duration-300 ease-out",
							style: { transform: mode === "in" ? "translateX(0)" : "translateX(100%)" }
						}), ["in", "up"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": mode === m,
							onClick: () => switchMode(m),
							className: cn("relative z-10 h-9 cursor-pointer rounded-full transition-colors", mode === m ? "text-ink" : "text-muted hover:text-ink"),
							children: m === "in" ? "Sign in" : "Create account"
						}, m))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-5 space-y-4",
						onSubmit: submit,
						noValidate: true,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("grid transition-all duration-300 ease-out", mode === "up" ? "grid-rows-[1fr] opacity-100" : "-mb-4 grid-rows-[0fr] opacity-0"),
								"aria-hidden": mode !== "up",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-hidden",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1 pb-0.5 text-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium",
												children: "Full name"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "relative block",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														value: name,
														onChange: (e) => setName(e.target.value),
														onBlur: () => setTouched((t) => ({
															...t,
															name: true
														})),
														tabIndex: mode === "up" ? 0 : -1,
														autoComplete: "name",
														placeholder: "Your name",
														className: fieldClass(Boolean(showNameErr), nameOk)
													}),
													nameOk ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "pin-pop absolute top-1/2 right-3 size-4 -translate-y-1/2 text-accent" }) : null
												]
											}),
											showNameErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-xs text-danger",
												children: "Enter your name."
											}) : null
										]
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Work email"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "relative block",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: emailRef,
												type: "email",
												value: email,
												onChange: (e) => setEmail(e.target.value),
												onBlur: () => setTouched((t) => ({
													...t,
													email: true
												})),
												autoComplete: "email",
												autoFocus: true,
												placeholder: "you@pincodeit.com",
												className: fieldClass(Boolean(showEmailErr), emailOk)
											}),
											emailOk ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "pin-pop absolute top-1/2 right-3 size-4 -translate-y-1/2 text-accent" }) : null
										]
									}),
									showEmailErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-xs text-danger",
										children: "Enter a valid email address."
									}) : null
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: "Password"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "relative block",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: showPw ? "text" : "password",
												value: password,
												onChange: (e) => setPassword(e.target.value),
												onBlur: () => setTouched((t) => ({
													...t,
													password: true
												})),
												onKeyUp: (e) => setCapsLock(e.getModifierState("CapsLock")),
												onKeyDown: (e) => setCapsLock(e.getModifierState("CapsLock")),
												autoComplete: mode === "up" ? "new-password" : "current-password",
												placeholder: mode === "up" ? "At least 12 characters" : "Your password",
												className: fieldClass(Boolean(showPwErr), mode === "up" && pwOk)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setShowPw((v) => !v),
												"aria-label": showPw ? "Hide password" : "Show password",
												"aria-pressed": showPw,
												className: "absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink",
												children: showPw ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4" })
											})
										]
									}),
									capsLock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "pin-pop block text-xs text-warn",
										children: "Caps Lock is on."
									}) : null,
									showPwErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-xs text-danger",
										children: mode === "in" ? "Enter your password." : "Use at least 12 characters."
									}) : null,
									mode === "up" && password.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "block pt-1",
										"aria-live": "polite",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "flex gap-1",
											children: [
												1,
												2,
												3,
												4
											].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("h-1.5 flex-1 rounded-full transition-colors duration-300", strength.score >= i ? strength.score <= 1 ? "bg-danger" : strength.score === 2 ? "bg-warn" : "bg-accent" : "bg-line") }, i))
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mt-1 block text-xs text-muted",
											children: strength.label
										})]
									}) : null
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between text-sm",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex cursor-pointer items-center gap-2 text-muted select-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: remember,
										onChange: (e) => setRemember(e.target.checked),
										className: "size-4 cursor-pointer accent-[var(--color-accent)]"
									}), "Remember my email"]
								})
							}),
							error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "alert",
								className: "pin-shake flex items-start gap-2 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
							}, shake) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Turnstile, {
								ref: captchaRef,
								onToken: onCaptcha
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: working || false,
								className: "pin-btn-primary group relative inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70",
								children: done ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "pin-pop size-4" }), " Opening your workspace…"] }) : busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }),
									" ",
									mode === "up" ? "Creating account…" : "Signing in…"
								] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [mode === "up" ? "Create account" : "Sign in", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 transition-transform duration-200 group-hover:translate-x-1" })] })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "my-5 flex items-center gap-3 text-xs text-muted",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-px flex-1 bg-line" }),
							"or continue with",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-px flex-1 bg-line" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-2 sm:grid-cols-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SocialButton, {
							label: "GitHub",
							loading: provider === "github",
							disabled: working || false,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GithubIcon, {}),
							onClick: () => social("github", () => signInWithGithub({
								callbackURL: "/",
								errorCallbackURL: "/login"
							}))
						}), GROK_PROVIDERS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SocialButton, {
							label: p.label,
							loading: provider === p.providerId,
							disabled: working,
							icon: providerIcon(p.idp),
							onClick: () => social(p.providerId, () => signIn(p.providerId, { callbackURL: "/" }))
						}, p.providerId))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-5 text-xs leading-relaxed text-muted",
						children: "The first person to finish setup becomes Super Admin. Later accounts need an invitation or administrator approval."
					})
				]
			})]
		})
	});
}
function SocialButton({ label, icon, loading, disabled, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		disabled,
		className: "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:bg-surface-2 hover:shadow-sm active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
		"aria-label": `Continue with ${label}`,
		children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : icon, label]
	});
}
//#endregion
export { LoginPage as component };
