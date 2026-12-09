import { o as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as shortStamp, h as errText } from "./format-bIM7_chS.mjs";
import { $ as openChannel, N as loadChannels, b as editMessage, c as createChannel, g as deleteMessage, k as listMembers, l as createDm, n as boot, nt as pulseTyping, rt as reactMessage, tt as pinMessage, wt as syncChannel, yt as sendMessage } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, i as Empty, l as Select, n as Button, o as Input, t as Badge } from "./ui-DetE83IR.mjs";
import { n as uploadInChunks } from "./transfer-Co4cEWOK.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/chat-Ch9txAbV.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ChatIndex({ scope }) {
	const client = useQueryClient();
	const channels = useQuery({
		queryKey: ["channels", scope ?? "all"],
		queryFn: () => loadChannels({ data: { scope: scope === "announcements" ? "channel" : scope } })
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers()
	});
	const [name, setName] = (0, import_react.useState)("");
	const [isPrivate, setIsPrivate] = (0, import_react.useState)(false);
	const [dm, setDm] = (0, import_react.useState)("");
	const rows = (channels.data ?? []).filter((channel) => scope !== "announcements" || channel.name === "announcements");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: scope === "dm" ? "Direct messages" : scope === "project" ? "Project channels" : scope === "announcements" ? "Announcements" : "Team chat",
		lede: "Messages are stored in the workspace database and stay after a refresh.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-[280px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [rows.map((channel) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/chat/$id",
					params: { id: channel.id },
					className: "flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block font-medium",
						children: channel.display
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-muted",
						children: [channel.description || channel.kind, channel.isPrivate ? " · private" : ""]
					})] }), channel.unread ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						tone: "accent",
						children: channel.unread
					}) : null]
				}, channel.id)), rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "No conversations",
					body: "Create a channel or start a direct message."
				}) : null]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "space-y-2 rounded-lg border border-line bg-surface p-4",
					onSubmit: async (event) => {
						event.preventDefault();
						try {
							const created = await createChannel({ data: {
								name,
								isPrivate
							} });
							setName("");
							toast.success("Channel created.");
							await client.invalidateQueries({ queryKey: ["channels"] });
							return created;
						} catch (error) {
							toast.error(errText(error));
						}
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "New channel"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: name,
							onChange: (event) => setName(event.target.value),
							placeholder: "channel-name",
							required: true
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: isPrivate,
								onChange: (event) => setIsPrivate(event.target.checked)
							}), " Private"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							children: "Create"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "space-y-2 rounded-lg border border-line bg-surface p-4",
					onSubmit: async (event) => {
						event.preventDefault();
						try {
							await createDm({ data: { userIds: [dm] } });
							toast.success("Conversation ready.");
							await client.invalidateQueries({ queryKey: ["channels"] });
						} catch (error) {
							toast.error(errText(error));
						}
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Direct message"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: dm,
							onChange: (event) => setDm(event.target.value),
							required: true,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Choose a teammate"
							}), (members.data ?? []).filter((member) => member.status === "active").map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: member.userId,
								children: member.name
							}, member.userId))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "outline",
							children: "Open"
						})
					]
				})]
			})]
		})
	});
}
function ChatRoom({ id }) {
	const client = useQueryClient();
	const session = useQuery({
		queryKey: ["boot"],
		queryFn: () => boot()
	});
	const room = useQuery({
		queryKey: ["channel", id],
		queryFn: () => openChannel({ data: { id } })
	});
	const [body, setBody] = (0, import_react.useState)("");
	const [reply, setReply] = (0, import_react.useState)(null);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [filter, setFilter] = (0, import_react.useState)("");
	const [link, setLink] = (0, import_react.useState)("connecting");
	const [progress, setProgress] = (0, import_react.useState)(null);
	const seen = (0, import_react.useRef)("");
	const fingerprint = (0, import_react.useRef)("");
	const mode = (0, import_react.useRef)(link);
	mode.current = link;
	const data = room.data;
	const me = session.data?.member?.userId;
	(0, import_react.useEffect)(() => {
		let stopped = false;
		let source = null;
		let poll = 0;
		const apply = async (mode) => {
			try {
				const sync = await syncChannel({ data: {
					id,
					after: seen.current || void 0
				} });
				if (stopped) return;
				seen.current = sync.serverTime;
				setLink(mode);
				if (sync.fingerprint !== fingerprint.current) {
					fingerprint.current = sync.fingerprint;
					await client.invalidateQueries({ queryKey: ["channel", id] });
				}
			} catch {
				if (!stopped) setLink("offline");
			}
		};
		const startPoll = () => {
			if (poll) return;
			setLink("polling");
			apply("polling");
			poll = window.setInterval(() => void apply("polling"), 2500);
		};
		try {
			source = new EventSource(`/api/chat/stream?channelId=${encodeURIComponent(id)}`);
			source.onopen = () => {
				if (!stopped) setLink("live");
			};
			source.onmessage = () => {
				if (!stopped) apply("live");
			};
			source.onerror = () => {
				source?.close();
				source = null;
				if (!stopped) startPoll();
			};
		} catch {
			startPoll();
		}
		const giveUp = window.setTimeout(() => {
			if (!stopped && mode.current === "connecting") startPoll();
		}, 4e3);
		return () => {
			stopped = true;
			source?.close();
			window.clearInterval(poll);
			window.clearTimeout(giveUp);
		};
	}, [client, id]);
	(0, import_react.useEffect)(() => {
		document.getElementById("chat-end")?.scrollIntoView({ block: "end" });
	}, [data?.messages.length]);
	async function submit(event) {
		event.preventDefault();
		try {
			if (editing) {
				await editMessage({ data: {
					messageId: editing,
					body
				} });
				setEditing(null);
			} else {
				await sendMessage({ data: {
					channelId: id,
					body,
					replyToId: reply || void 0
				} });
				setReply(null);
			}
			setBody("");
			await client.invalidateQueries({ queryKey: ["channel", id] });
		} catch (error) {
			toast.error(errText(error));
		}
	}
	if (room.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Conversation unavailable",
		body: errText(room.error)
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: data?.channel.display ?? "Chat",
		lede: data?.channel.description || "Messages stay in the database. Live updates use server events, and fall back to polling if the stream drops.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-2 flex flex-wrap items-center gap-2 text-xs text-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: link === "live" ? "Live" : link === "polling" ? "Polling" : link === "offline" ? "Disconnected" : "Connecting" }), (data?.people ?? []).map((person) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [person.name, person.online ? " · online" : ""] }, person.userId))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				value: filter,
				onChange: (event) => setFilter(event.target.value),
				placeholder: "Search this conversation"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-h-[60vh] space-y-3 overflow-y-auto rounded-lg border border-line bg-surface p-3",
				children: [
					(data?.messages ?? []).filter((message) => message.pinned).map((message) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "rounded-md bg-accent-soft px-2 py-1 text-xs text-accent",
						children: [
							"Pinned · ",
							message.author,
							": ",
							message.body
						]
					}, `pin-${message.id}`)),
					(data?.messages ?? []).filter((message) => !filter.trim() || `${message.author} ${message.body} ${message.fileName ?? ""}`.toLowerCase().includes(filter.trim().toLowerCase())).map((message) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-baseline gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: message.author
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-muted",
									children: [shortStamp(message.createdAt), message.editedAt ? " · edited" : ""]
								})]
							}),
							message.deleted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-muted",
								children: "Message removed. The audit entry remains."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "whitespace-pre-wrap",
								children: message.body
							}),
							message.fileId && message.fileName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/files/$id",
								params: { id: message.fileId },
								className: "text-xs text-accent",
								children: message.fileName
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 flex flex-wrap gap-2 text-xs",
								children: [message.reactions.map((reaction) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									className: "rounded-full bg-surface-2 px-2",
									onClick: () => void reactMessage({ data: {
										messageId: message.id,
										emoji: reaction.emoji
									} }).then(() => client.invalidateQueries({ queryKey: ["channel", id] })),
									children: [
										reaction.emoji,
										" ",
										reaction.userIds.length
									]
								}, reaction.emoji)), !message.deleted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => {
											setReply(message.id);
										},
										children: "Reply"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => void reactMessage({ data: {
											messageId: message.id,
											emoji: "👍"
										} }).then(() => client.invalidateQueries({ queryKey: ["channel", id] })),
										children: "React"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => void pinMessage({ data: { messageId: message.id } }).then(() => client.invalidateQueries({ queryKey: ["channel", id] })),
										children: "Pin"
									}),
									message.userId === me ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => {
											setEditing(message.id);
											setBody(message.body);
										},
										children: "Edit"
									}) : null,
									message.userId === me ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => void deleteMessage({ data: { messageId: message.id } }).then(() => client.invalidateQueries({ queryKey: ["channel", id] })),
										children: "Delete"
									}) : null
								] }) : null]
							})
						]
					}, message.id)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { id: "chat-end" })
				]
			}),
			(data?.typing ?? []).length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-xs text-muted",
				children: [data?.typing.map((person) => person.name).join(", "), " typing…"]
			}) : null,
			reply ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-xs text-muted",
				children: ["Replying ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setReply(null),
					children: "cancel"
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 flex gap-2",
				onSubmit: submit,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: body,
						onChange: (event) => {
							setBody(event.target.value);
							pulseTyping({ data: { channelId: id } });
						},
						placeholder: "Write a message. @NameWithoutSpaces or @all"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex h-10 cursor-pointer items-center rounded-md border border-line px-3 text-sm",
						children: [progress != null ? `${Math.round(progress * 100)}%` : "File", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "hidden",
							type: "file",
							onChange: async (event) => {
								const file = event.target.files?.[0];
								event.target.value = "";
								if (!file) return;
								try {
									setProgress(0);
									const uploaded = await uploadInChunks(file, { category: "chat-files" }, setProgress);
									await sendMessage({ data: {
										channelId: id,
										body: body || file.name,
										fileId: uploaded.id
									} });
									setBody("");
									await client.invalidateQueries({ queryKey: ["channel", id] });
								} catch (error) {
									toast.error(errText(error));
								} finally {
									setProgress(null);
								}
							}
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						children: "Send"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
				label: "",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {})
			})
		]
	});
}
//#endregion
export { ChatRoom as n, ChatIndex as t };
