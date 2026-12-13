import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { Dt as Activity, E as Phone, F as Mail, G as KeyRound, I as LogOut, P as MapPin, R as LoaderCircle, W as Laptop, _t as Briefcase, a as UserRound, bt as Bell, ht as Calendar, l as Trash2, lt as CircleCheck, mt as Camera, st as Clock, y as ShieldCheck } from "../_libs/lucide-react.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { c as Page, f as cn } from "./ui-BVP0V5YP.mjs";
import { s as ROLE_LABEL } from "./format-bIM7_chS.mjs";
import { Ft as updateMyProfile, T as getMyProfile } from "./fns-B5jrXEDL.mjs";
import { t as authClient } from "./client-fHLF5Gb3.mjs";
import { n as AvatarFallback, r as AvatarImage, t as Avatar } from "./avatar-DdstcbhQ.mjs";
import { t as Label$1 } from "../_libs/radix-ui__react-label.mjs";
import { t as Separator$1 } from "../_libs/radix-ui__react-separator.mjs";
import { n as SwitchThumb, t as Switch$1 } from "../_libs/@radix-ui/react-switch+[...].mjs";
import { i as TabsTrigger$1, n as TabsContent$1, r as TabsList$1, t as Tabs$1 } from "../_libs/radix-ui__react-tabs.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/profile-BTrG0Eff.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Card = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	className: cn("rounded-xl border border-line bg-surface text-ink shadow-card", className),
	...props
}));
Card.displayName = "Card";
var CardHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col gap-1.5 p-5 pb-3", className),
	...props
});
var CardTitle = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
	className: cn("text-base leading-none font-semibold tracking-tight", className),
	...props
});
var CardDescription = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
	className: cn("text-sm text-muted", className),
	...props
});
var CardContent = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("p-5 pt-2", className),
	...props
});
var CardFooter = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex items-center gap-2 border-t border-line p-4", className),
	...props
});
var Label = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label$1, {
	ref,
	className: cn("text-sm leading-none font-medium text-ink peer-disabled:opacity-70", className),
	...props
}));
Label.displayName = "Label";
var field = "w-full rounded-md border border-line bg-surface px-3 text-sm text-ink shadow-xs transition-colors placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60";
var Input = import_react.forwardRef(({ className, type, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
	ref,
	type,
	className: cn(field, "h-10", className),
	...props
}));
Input.displayName = "Input";
var Textarea = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
	ref,
	className: cn(field, "min-h-24 resize-y py-2", className),
	...props
}));
Textarea.displayName = "Textarea";
var Separator = import_react.forwardRef(({ className, orientation = "horizontal", decorative = true, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Separator$1, {
	ref,
	decorative,
	orientation,
	className: cn("shrink-0 bg-line", orientation === "horizontal" ? "h-px w-full" : "h-full w-px", className),
	...props
}));
Separator.displayName = "Separator";
var Switch = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch$1, {
	ref,
	className: cn("peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-accent data-[state=unchecked]:bg-line", className),
	...props,
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchThumb, { className: "pointer-events-none block size-5 rounded-full bg-white shadow-md transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0" })
}));
Switch.displayName = "Switch";
var badgeVariants = cva("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors", {
	variants: { variant: {
		default: "border-transparent bg-accent text-accent-fg",
		secondary: "border-transparent bg-surface-2 text-ink",
		outline: "border-line text-ink",
		success: "border-transparent bg-ok-soft text-accent-ink",
		warning: "border-transparent bg-warn-soft text-warn",
		destructive: "border-transparent bg-danger-soft text-danger"
	} },
	defaultVariants: { variant: "default" }
});
function Badge({ className, variant, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn(badgeVariants({ variant }), className),
		...props
	});
}
var buttonVariants = cva("inline-flex cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]", {
	variants: {
		variant: {
			default: "bg-accent text-accent-fg shadow-xs hover:bg-accent-hover",
			outline: "border border-line bg-surface text-ink shadow-xs hover:bg-surface-2",
			secondary: "bg-surface-2 text-ink hover:bg-line/60",
			ghost: "text-ink hover:bg-surface-2",
			destructive: "bg-danger text-danger-fg shadow-xs hover:opacity-90"
		},
		size: {
			default: "h-10 px-4",
			sm: "h-9 px-3",
			icon: "size-9"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = import_react.forwardRef(({ className, variant, size, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
	ref,
	className: cn(buttonVariants({
		variant,
		size
	}), className),
	...props
}));
Button.displayName = "Button";
var Tabs = Tabs$1;
var TabsList = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsList$1, {
	ref,
	className: cn("inline-flex h-10 max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-surface-2 p-1 text-muted", className),
	...props
}));
TabsList.displayName = "TabsList";
var TabsTrigger = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger$1, {
	ref,
	className: cn("inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-sm", className),
	...props
}));
TabsTrigger.displayName = "TabsTrigger";
var TabsContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent$1, {
	ref,
	className: cn("mt-4 focus-visible:outline-none", className),
	...props
}));
TabsContent.displayName = "TabsContent";
var initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
var date = (iso) => iso ? new Intl.DateTimeFormat(void 0, { dateStyle: "medium" }).format(new Date(iso)) : "—";
var ago = (iso) => {
	if (!iso) return "—";
	const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 6e4));
	if (m < 1) return "just now";
	if (m < 60) return `${m} min ago`;
	if (m < 1440) return `${Math.round(m / 60)} h ago`;
	return `${Math.round(m / 1440)} d ago`;
};
var hours = (minutes) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
/** Crop to a square and shrink so the stored picture stays tiny (about 10 KB). */
async function resizeImage(file, size = 192) {
	if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error("Choose a PNG, JPEG or WebP picture.");
	if (file.size > 8388608) throw new Error("That picture is too large (8 MB max).");
	const bitmap = await createImageBitmap(file);
	const side = Math.min(bitmap.width, bitmap.height);
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Your browser cannot process pictures.");
	ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
	return canvas.toDataURL("image/jpeg", .85);
}
function ProfilePage() {
	const qc = useQueryClient();
	const profile = useQuery({
		queryKey: ["profile"],
		queryFn: () => getMyProfile()
	});
	const [busyPic, setBusyPic] = (0, import_react.useState)(false);
	const fileRef = (0, import_react.useRef)(null);
	async function save(input, message = "Saved") {
		try {
			const next = await updateMyProfile({ data: input });
			qc.setQueryData(["profile"], next);
			qc.invalidateQueries({ queryKey: ["boot"] });
			qc.invalidateQueries({ queryKey: ["avatar"] });
			toast.success(message);
			return true;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Could not save.");
			return false;
		}
	}
	async function onPick(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setBusyPic(true);
		try {
			await save({ avatarUrl: await resizeImage(file) }, "Profile picture updated");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Could not use that picture.");
		} finally {
			setBusyPic(false);
		}
	}
	if (profile.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My profile",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-64 animate-pulse rounded-xl bg-surface-2" })
	});
	if (profile.isError || !profile.data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My profile",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-danger",
			children: "Your profile could not be loaded. Refresh and try again."
		})
	});
	const p = profile.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "My profile",
		lede: "Your personal details and settings. Only you can see and change this page.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileRef,
				type: "file",
				accept: "image/png,image/jpeg,image/webp",
				className: "hidden",
				onChange: onPick
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-28 bg-gradient-to-r from-accent/80 via-accent to-info/70 sm:h-32" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-5 pb-5 sm:px-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative -mt-12 w-fit sm:-mt-14",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Avatar, {
									className: "size-24 border-4 border-surface shadow-md sm:size-28",
									children: [p.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage, {
										src: p.avatarUrl,
										alt: p.name
									}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback, {
										className: "text-2xl",
										children: initials(p.name)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": "Change profile picture",
									onClick: () => fileRef.current?.click(),
									disabled: busyPic,
									className: "keep-round absolute right-0 bottom-0 grid size-9 cursor-pointer place-items-center rounded-full border-2 border-surface bg-accent text-accent-fg shadow transition-transform hover:scale-105 disabled:opacity-60",
									children: busyPic ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "size-4" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1 sm:pt-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "truncate text-xl font-semibold tracking-tight",
										children: p.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm text-muted",
										children: [p.jobTitle, p.department].filter(Boolean).join(" · ") || "Add your job title in Details"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2 flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
												variant: "default",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-3" }),
													" ",
													ROLE_LABEL[p.role] ?? p.role
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
												variant: "success",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3" }),
													" ",
													p.status === "active" ? "Active" : p.status
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex items-center gap-1 text-xs text-muted",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "size-3.5" }),
													" ",
													p.email
												]
											})
										]
									})
								]
							}),
							p.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "sm:mt-3",
								onClick: () => void save({ avatarUrl: null }, "Profile picture removed"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" }), " Remove picture"]
							}) : null
						]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tabs, {
				defaultValue: "overview",
				className: "mt-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "overview",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "size-4" }), " Overview"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "details",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-4" }), " Details"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "notifications",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }), " Notifications"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "security",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-4" }), " Security"]
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "overview",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overview, { p })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "details",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Details, {
							p,
							save
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "notifications",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notifications, {
							p,
							save
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "security",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Security, {})
					})
				]
			})
		]
	});
}
function Stat({ label, value, tone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs font-medium text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: `mt-1 text-2xl font-semibold tracking-tight ${tone ?? ""}`,
			children: value
		})]
	});
}
function Overview({ p }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 lg:grid-cols-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 lg:col-span-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-3 md:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Open tasks",
						value: p.stats.open
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Completed",
						value: p.stats.completed
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Overdue",
						value: p.stats.overdue,
						tone: p.stats.overdue ? "text-danger" : ""
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Logged this month",
						value: hours(p.stats.minutesThisMonth)
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Recent activity" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: "Your last actions in the workspace." })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: p.activity.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-6 text-center text-sm text-muted",
				children: "Nothing yet. Your actions will show up here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "divide-y divide-line",
				children: p.activity.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-start justify-between gap-3 py-2.5 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "min-w-0",
						children: a.detail || a.action
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "shrink-0 text-xs text-muted",
						children: ago(a.at)
					})]
				}, a.id))
			}) })] })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "h-fit",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "About" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "space-y-3 text-sm",
				children: [
					p.bio ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "leading-relaxed text-ink/90",
						children: p.bio
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted",
						children: "No bio yet. Add one in Details."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Separator, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Briefcase, { className: "size-4" }),
						text: [p.jobTitle, p.department].filter(Boolean).join(" · ") || "—"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4" }),
						text: p.location || "—"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "size-4" }),
						text: p.phone || "—"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-4" }),
						text: p.timezone || "—"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "size-4" }),
						text: `Joined ${date(p.joinedAt)}`
					})
				]
			})]
		})]
	});
}
function Row({ icon, text }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-2.5 text-ink/90",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted",
			children: icon
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "min-w-0 truncate",
			children: text
		})]
	});
}
function Details({ p, save }) {
	const zones = (0, import_react.useMemo)(() => {
		try {
			return Intl.supportedValuesOf("timeZone");
		} catch {
			return ["UTC", "Asia/Dhaka"];
		}
	}, []);
	const [f, setF] = (0, import_react.useState)({
		name: p.name,
		jobTitle: p.jobTitle,
		department: p.department,
		phone: p.phone,
		location: p.location,
		timezone: p.timezone,
		bio: p.bio
	});
	const [saving, setSaving] = (0, import_react.useState)(false);
	const dirty = Object.keys(f).some((k) => f[k] !== p[k]);
	const set = (k) => (e) => setF((s) => ({
		...s,
		[k]: e.target.value
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
		onSubmit: async (e) => {
			e.preventDefault();
			setSaving(true);
			await save(f, "Profile saved");
			setSaving(false);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Personal details" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: "Teammates see your name, job title and department. Phone, location and bio are shown to people in your workspace on your profile only." })] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "grid gap-4 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-name",
							children: "Full name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "pf-name",
							value: f.name,
							onChange: set("name"),
							required: true,
							maxLength: 80,
							autoComplete: "name"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-email",
							children: "Email"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "pf-email",
							value: p.email,
							disabled: true,
							readOnly: true
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-job",
							children: "Job title"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "pf-job",
							value: f.jobTitle,
							onChange: set("jobTitle"),
							maxLength: 80,
							placeholder: "e.g. Web designer",
							autoComplete: "organization-title"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-dept",
							children: "Department"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "pf-dept",
							value: f.department,
							onChange: set("department"),
							maxLength: 80
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-phone",
							children: "Phone"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "pf-phone",
							type: "tel",
							value: f.phone,
							onChange: set("phone"),
							maxLength: 32,
							placeholder: "+880 1XXX-XXXXXX",
							autoComplete: "tel"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-loc",
							children: "Location"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "pf-loc",
							value: f.location,
							onChange: set("location"),
							maxLength: 80,
							placeholder: "City, country",
							autoComplete: "address-level2"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "pf-tz",
							children: "Time zone"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							id: "pf-tz",
							value: f.timezone,
							onChange: set("timezone"),
							className: "h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:outline-none",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Not set"
							}), zones.map((z) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: z,
								children: z.replaceAll("_", " ")
							}, z))]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "pf-bio",
								children: "Bio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-muted",
								children: [f.bio.length, "/400"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							id: "pf-bio",
							value: f.bio,
							onChange: set("bio"),
							maxLength: 400,
							placeholder: "A line or two about what you do."
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardFooter, {
				className: "justify-end",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: "ghost",
					disabled: !dirty || saving,
					onClick: () => setF({
						name: p.name,
						jobTitle: p.jobTitle,
						department: p.department,
						phone: p.phone,
						location: p.location,
						timezone: p.timezone,
						bio: p.bio
					}),
					children: "Reset"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "submit",
					disabled: !dirty || saving,
					children: [saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : null, " Save changes"]
				})]
			})
		] })
	});
}
function Notifications({ p, save }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Notifications" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: "Choose what appears in your bell. Changes save instantly." })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
		className: "divide-y divide-line",
		children: [
			{
				key: "notifyTasks",
				title: "Task updates",
				body: "When a task is assigned to you, changes status, or is due soon."
			},
			{
				key: "notifyMentions",
				title: "Mentions",
				body: "When someone @mentions you in chat or a comment."
			},
			{
				key: "notifyFiles",
				title: "File activity",
				body: "When a file is shared with you or updated."
			}
		].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-4 py-3.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
				htmlFor: i.key,
				children: i.title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: i.body
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
				id: i.key,
				checked: p[i.key],
				onCheckedChange: (v) => void save({ [i.key]: v }, "Preference saved")
			})]
		}, i.key))
	})] });
}
function deviceName(ua) {
	if (!ua) return "Unknown device";
	const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
	const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
	return os ? `${browser} on ${os}` : browser;
}
function Security() {
	const currentToken = (authClient.useSession().data?.session)?.token;
	const accounts = useQuery({
		queryKey: ["auth-accounts"],
		queryFn: async () => (await authClient.listAccounts()).data ?? []
	});
	const sessions = useQuery({
		queryKey: ["auth-sessions"],
		queryFn: async () => (await authClient.listSessions()).data ?? []
	});
	const qc = useQueryClient();
	const hasPassword = (accounts.data ?? []).some((a) => a.providerId === "credential");
	const [cur, setCur] = (0, import_react.useState)("");
	const [next, setNext] = (0, import_react.useState)("");
	const [again, setAgain] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => setError(null), [
		cur,
		next,
		again
	]);
	async function change(e) {
		e.preventDefault();
		if (next.length < 12) return setError("Use at least 12 characters.");
		if (next !== again) return setError("The new passwords do not match.");
		if (next === cur) return setError("Choose a password different from the current one.");
		setBusy(true);
		const res = await authClient.changePassword({
			currentPassword: cur,
			newPassword: next,
			revokeOtherSessions: true
		});
		setBusy(false);
		if (res.error) return setError(res.error.message ?? "Could not change the password.");
		setCur("");
		setNext("");
		setAgain("");
		toast.success("Password changed. Other devices were signed out.");
		qc.invalidateQueries({ queryKey: ["auth-sessions"] });
	}
	const providers = (accounts.data ?? []).map((a) => a.providerId === "credential" ? "Email & password" : a.providerId.replace(/^./, (c) => c.toUpperCase()));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 lg:grid-cols-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "h-fit",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Password" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: hasPassword ? "Use at least 12 characters. Changing it signs out your other devices." : "You sign in with a connected account, so there is no password to change." })] }), hasPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: change,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "pw-cur",
								children: "Current password"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "pw-cur",
								type: "password",
								autoComplete: "current-password",
								value: cur,
								onChange: (e) => setCur(e.target.value),
								required: true
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "pw-new",
								children: "New password"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "pw-new",
								type: "password",
								autoComplete: "new-password",
								value: next,
								onChange: (e) => setNext(e.target.value),
								minLength: 12,
								maxLength: 128,
								required: true
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "pw-again",
								children: "Confirm new password"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "pw-again",
								type: "password",
								autoComplete: "new-password",
								value: again,
								onChange: (e) => setAgain(e.target.value),
								required: true
							})]
						}),
						error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							role: "alert",
							className: "text-sm text-danger",
							children: error
						}) : null
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardFooter, {
					className: "justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "submit",
						disabled: busy || !cur || !next || !again,
						children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : null, " Update password"]
					})
				})]
			}) : null]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Sign-in methods" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: "How you can get into your account." })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "flex flex-wrap gap-2",
				children: accounts.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm text-muted",
					children: "Loading…"
				}) : providers.length ? providers.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
					variant: "secondary",
					children: n
				}, n)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm text-muted",
					children: "None found."
				})
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Active sessions" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: "Devices currently signed in to your account." })] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "space-y-2",
					children: (sessions.data ?? []).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3 rounded-lg border border-line p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, { className: "size-5 shrink-0 text-muted" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "truncate text-sm font-medium",
									children: [
										deviceName(s.userAgent),
										" ",
										s.token === currentToken ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											variant: "success",
											className: "ml-1",
											children: "This device"
										}) : null
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "truncate text-xs text-muted",
									children: ["Signed in ", date(String(s.createdAt))]
								})]
							})]
						}), s.token !== currentToken ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: async () => {
								await authClient.revokeSession({ token: s.token });
								qc.invalidateQueries({ queryKey: ["auth-sessions"] });
								toast.success("Device signed out");
							},
							children: "Sign out"
						}) : null]
					}, s.token))
				}),
				(sessions.data?.length ?? 0) > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardFooter, {
					className: "justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: async () => {
							await authClient.revokeOtherSessions();
							qc.invalidateQueries({ queryKey: ["auth-sessions"] });
							toast.success("Signed out of all other devices");
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), " Sign out other devices"]
					})
				}) : null
			] })]
		})]
	});
}
var SplitComponent = ProfilePage;
//#endregion
export { SplitComponent as component };
