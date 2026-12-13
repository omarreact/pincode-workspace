import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { R as LoaderCircle, ft as Check, n as Wifi, rt as Download, t as X, x as Send } from "../_libs/lucide-react.mjs";
import { c as Page, i as Empty } from "./ui-BVP0V5YP.mjs";
import { at as nearbySend, it as nearbyPoll } from "./fns-B5jrXEDL.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/nearby-BiQvWFwY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ICE = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
var CHUNK = 65536;
var HIGH_WATER = 8388608;
function fmt(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	const units = [
		"KB",
		"MB",
		"GB",
		"TB"
	];
	let v = bytes / 1024;
	let i = 0;
	while (v >= 1024 && i < units.length - 1) {
		v /= 1024;
		i++;
	}
	return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}
var sid = () => crypto.randomUUID();
function NearbyPage() {
	const [peers, setPeers] = (0, import_react.useState)([]);
	const [transfers, setTransfers] = (0, import_react.useState)([]);
	const [error, setError] = (0, import_react.useState)(null);
	const sessions = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const peersRef = (0, import_react.useRef)([]);
	const after = (0, import_react.useRef)(0);
	const pickFor = (0, import_react.useRef)(null);
	const input = (0, import_react.useRef)(null);
	const patch = (0, import_react.useCallback)((id, change) => {
		setTransfers((list) => list.map((t) => t.id === id ? {
			...t,
			...change
		} : t));
	}, []);
	const signal = (0, import_react.useCallback)(async (to, kind, id, data) => {
		await nearbySend({ data: {
			to,
			kind,
			payload: JSON.stringify({
				sid: id,
				data
			})
		} });
	}, []);
	const makePc = (0, import_react.useCallback)((id, peerId) => {
		const pc = new RTCPeerConnection({ iceServers: ICE });
		const session = {
			pc,
			queue: [],
			remoteSet: false
		};
		pc.onicecandidate = (e) => {
			if (e.candidate) signal(peerId, "ice", id, e.candidate.toJSON()).catch(() => void 0);
		};
		pc.onconnectionstatechange = () => {
			if (pc.connectionState === "failed") patch(id, {
				state: "failed",
				error: "Could not connect directly."
			});
		};
		sessions.current.set(id, session);
		return session;
	}, [patch, signal]);
	const wireChannel = (0, import_react.useCallback)((id, session, dc, dir) => {
		session.dc = dc;
		dc.binaryType = "arraybuffer";
		dc.bufferedAmountLowThreshold = HIGH_WATER / 2;
		let received = 0;
		const stream = async () => {
			const file = session.file;
			let offset = 0;
			patch(id, { state: "active" });
			while (offset < file.size) {
				if (dc.readyState !== "open") throw new Error("Connection closed.");
				if (dc.bufferedAmount > HIGH_WATER) await new Promise((r) => dc.addEventListener("bufferedamountlow", () => r(), { once: true }));
				const buf = await file.slice(offset, offset + CHUNK).arrayBuffer();
				dc.send(buf);
				offset += buf.byteLength;
				patch(id, { done: offset });
			}
			dc.send(JSON.stringify({ t: "done" }));
			patch(id, {
				state: "done",
				done: file.size
			});
		};
		dc.onopen = () => {
			if (dir === "send" && session.file) {
				const f = session.file;
				dc.send(JSON.stringify({
					t: "meta",
					name: f.name,
					size: f.size,
					mime: f.type || "application/octet-stream"
				}));
			}
		};
		dc.onmessage = async (event) => {
			try {
				if (typeof event.data === "string") {
					const msg = JSON.parse(event.data);
					if (msg.t === "meta" && dir === "receive") {
						session.meta = {
							name: String(msg.name ?? "file"),
							size: Number(msg.size ?? 0),
							mime: String(msg.mime ?? "")
						};
						patch(id, {
							name: session.meta.name,
							size: session.meta.size,
							state: "pending"
						});
					} else if (msg.t === "accept" && dir === "send") await stream();
					else if (msg.t === "reject" && dir === "send") patch(id, { state: "declined" });
					else if (msg.t === "done" && dir === "receive") {
						const blob = await session.sink?.close();
						if (blob && session.meta) {
							const url = URL.createObjectURL(blob);
							const a = document.createElement("a");
							a.href = url;
							a.download = session.meta.name;
							a.click();
							setTimeout(() => URL.revokeObjectURL(url), 6e4);
						}
						patch(id, {
							state: "done",
							done: session.meta?.size ?? received
						});
						session.pc.close();
					}
					return;
				}
				const chunk = event.data;
				received += chunk.byteLength;
				await session.sink?.write(chunk);
				patch(id, { done: received });
			} catch (err) {
				patch(id, {
					state: "failed",
					error: err instanceof Error ? err.message : "Transfer failed."
				});
			}
		};
		dc.onclose = () => {
			setTransfers((list) => list.map((t) => t.id === id && (t.state === "active" || t.state === "waiting") ? {
				...t,
				state: "failed",
				error: "Connection closed."
			} : t));
		};
	}, [patch]);
	const sendFile = (0, import_react.useCallback)(async (peer, file) => {
		const id = sid();
		setTransfers((l) => [{
			id,
			peerId: peer.userId,
			peerName: peer.name,
			dir: "send",
			name: file.name,
			size: file.size,
			done: 0,
			state: "waiting"
		}, ...l]);
		try {
			const session = makePc(id, peer.userId);
			session.file = file;
			const dc = session.pc.createDataChannel("file", { ordered: true });
			wireChannel(id, session, dc, "send");
			const offer = await session.pc.createOffer();
			await session.pc.setLocalDescription(offer);
			await signal(peer.userId, "offer", id, session.pc.localDescription);
		} catch (err) {
			patch(id, {
				state: "failed",
				error: err instanceof Error ? err.message : "Could not start."
			});
		}
	}, [
		makePc,
		patch,
		signal,
		wireChannel
	]);
	const flushQueue = async (session) => {
		session.remoteSet = true;
		for (const c of session.queue.splice(0)) await session.pc.addIceCandidate(c).catch(() => void 0);
	};
	const handleSignal = (0, import_react.useCallback)(async (s) => {
		let parsed;
		try {
			parsed = JSON.parse(s.payload);
		} catch {
			return;
		}
		const id = parsed.sid;
		if (s.kind === "offer") {
			const peer = peersRef.current.find((p) => p.userId === s.from);
			setTransfers((l) => [{
				id,
				peerId: s.from,
				peerName: peer?.name ?? "Someone nearby",
				dir: "receive",
				name: "Incoming file",
				size: 0,
				done: 0,
				state: "waiting"
			}, ...l]);
			const session = makePc(id, s.from);
			session.pc.ondatachannel = (e) => wireChannel(id, session, e.channel, "receive");
			await session.pc.setRemoteDescription(parsed.data);
			await flushQueue(session);
			const answer = await session.pc.createAnswer();
			await session.pc.setLocalDescription(answer);
			await signal(s.from, "answer", id, session.pc.localDescription);
		} else if (s.kind === "answer") {
			const session = sessions.current.get(id);
			if (!session) return;
			await session.pc.setRemoteDescription(parsed.data);
			await flushQueue(session);
		} else if (s.kind === "ice") {
			const session = sessions.current.get(id);
			if (!session) return;
			if (session.remoteSet) await session.pc.addIceCandidate(parsed.data).catch(() => void 0);
			else session.queue.push(parsed.data);
		}
	}, [
		makePc,
		signal,
		wireChannel
	]);
	(0, import_react.useEffect)(() => {
		let stop = false;
		let timer;
		const busy = () => [...sessions.current.values()].some((s) => s.pc.connectionState === "connecting" || s.pc.connectionState === "new");
		const tick = async () => {
			try {
				const res = await nearbyPoll({ data: { after: after.current } });
				if (stop) return;
				peersRef.current = res.peers;
				setPeers(res.peers);
				setError(null);
				for (const s of res.signals) {
					after.current = Math.max(after.current, s.id);
					await handleSignal(s);
				}
			} catch (err) {
				if (!stop) setError(err instanceof Error ? err.message : "Lost connection to the server.");
			}
			if (!stop) timer = setTimeout(tick, document.hidden ? 5e3 : busy() ? 600 : 3e3);
		};
		tick();
		return () => {
			stop = true;
			clearTimeout(timer);
		};
	}, [handleSignal]);
	(0, import_react.useEffect)(() => () => {
		for (const s of sessions.current.values()) s.pc.close();
		sessions.current.clear();
	}, []);
	async function accept(t) {
		const session = sessions.current.get(t.id);
		const meta = session?.meta;
		if (!session?.dc || !meta) return;
		try {
			const w = window;
			if (w.showSaveFilePicker) {
				const writable = await (await w.showSaveFilePicker({ suggestedName: meta.name })).createWritable();
				session.sink = {
					write: (c) => writable.write(c),
					close: async () => (await writable.close(), null)
				};
			} else {
				const parts = [];
				session.sink = {
					write: (c) => void parts.push(c),
					close: async () => new Blob(parts, { type: meta.mime })
				};
			}
		} catch {
			return;
		}
		patch(t.id, { state: "active" });
		session.dc.send(JSON.stringify({ t: "accept" }));
	}
	function decline(t) {
		sessions.current.get(t.id)?.dc?.send(JSON.stringify({ t: "reject" }));
		sessions.current.get(t.id)?.pc.close();
		patch(t.id, { state: "declined" });
	}
	function onPick(e) {
		const peer = peers.find((p) => p.userId === pickFor.current);
		const files = [...e.target.files ?? []];
		e.target.value = "";
		if (peer) for (const f of files) sendFile(peer, f);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Nearby share",
		lede: "Send files straight to teammates on the same Wi-Fi or office network. Files go device to device and are never uploaded to the server.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: input,
				type: "file",
				multiple: true,
				className: "hidden",
				onChange: onPick
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-4 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mb-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "mb-3 flex items-center gap-2 text-sm font-semibold text-ink",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "size-4" }), " On your network"]
				}), peers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "No one nearby yet",
					body: "Ask a teammate on the same network to open this page. They appear here within a few seconds."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
					children: peers.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-0 truncate text-sm font-medium",
							children: p.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "pin-btn-primary inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold",
							onClick: () => {
								pickFor.current = p.userId;
								input.current?.click();
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-4" }), " Send file"]
						})]
					}, p.userId))
				})]
			}),
			transfers.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mb-3 text-sm font-semibold text-ink",
				children: "Transfers"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "space-y-2",
				children: transfers.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-lg border border-line bg-surface p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-medium",
								children: t.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted",
								children: [
									t.dir === "send" ? "To" : "From",
									" ",
									t.peerName,
									t.size ? ` · ${fmt(t.size)}` : "",
									t.state === "active" && t.size ? ` · ${Math.round(t.done / t.size * 100)}%` : "",
									t.state === "waiting" ? t.dir === "send" ? " · waiting for them to accept…" : " · connecting…" : "",
									t.state === "declined" ? " · declined" : "",
									t.state === "failed" ? ` · ${t.error ?? "failed"}` : ""
								]
							})]
						}), t.state === "pending" && t.dir === "receive" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "pin-btn-primary inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-sm font-semibold",
								onClick: () => void accept(t),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }), " Accept"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-sm",
								onClick: () => decline(t),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), " Decline"]
							})]
						}) : t.state === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-5 text-ok" }) : t.state === "active" || t.state === "waiting" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-5 animate-spin text-muted" }) : null]
					}), t.state === "active" && t.size ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full bg-accent transition-[width]",
							style: { width: `${Math.min(100, t.done / t.size * 100)}%` }
						})
					}) : null]
				}, t.id))
			})] }) : null
		]
	});
}
var SplitComponent = NearbyPage;
//#endregion
export { SplitComponent as component };
