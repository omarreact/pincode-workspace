import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { getAutoSave, saveToDrive, shareDriveFile } from "@/lib/drive";
import { playSound, showSystemNotification } from "@/lib/sound";
import { declineCall, nearbyIce, nearbyPoll, nearbySend } from "@/server/fns";

const FALLBACK_ICE: RTCIceServer[] = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
const CONNECT_TIMEOUT_MS = 25_000;
const ANSWER_TIMEOUT_MS = 45_000;
const CHUNK = 64 * 1024;
const HIGH_WATER = 8 * 1024 * 1024;

export type Peer = { userId: string; name: string; nearby?: boolean };
export type Transfer = {
  id: string;
  peerId: string;
  peerName: string;
  dir: "send" | "receive";
  name: string;
  size: number;
  done: number;
  state: "waiting" | "pending" | "active" | "done" | "failed" | "declined" | "cancelled";
  error?: string;
  file?: File;
  kind?: "file" | "text";
  blob?: Blob;
  drive?: string;
  text?: string;
  speed?: number;
  at?: number;
  /** True when the connection dropped part-way and the same transfer can carry on from where it stopped. */
  resumable?: boolean;
  note?: string;
};
type Session = {
  pc: RTCPeerConnection;
  dc?: RTCDataChannel;
  queue: RTCIceCandidateInit[];
  remoteSet: boolean;
  file?: File;
  sink?: Sink;
  meta?: { name: string; size: number; mime: string };
  asked?: boolean;
  text?: string;
  timer?: ReturnType<typeof setTimeout>;
  received?: number;
  resumed?: boolean;
  finished?: boolean;
};

type Paused = { meta: { name: string; size: number; mime: string }; sink: Sink; received: number; peerId: string; timer: ReturnType<typeof setTimeout> };
const RESUME_TRIES = 3;
const PAUSE_KEEP_MS = 5 * 60_000;

export function fmt(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}

const sid = () => crypto.randomUUID();

/** A short code both people can read out loud to confirm they are on the same transfer. */
export function pairCode(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return String(Math.abs(h) % 10000).padStart(4, "0");
}

/** Biggest file we dare to hold in memory when the browser cannot write to disk while receiving. */
const MEMORY_LIMIT = 1.5 * 1024 * 1024 * 1024;

type Sink = { write: (c: ArrayBuffer) => Promise<void> | void; close: () => Promise<Blob | null>; abort?: () => Promise<void> };

/**
 * Receives into the browser's private file store (OPFS) so even multi-gigabyte files never sit in memory.
 * Returns null where the browser cannot do that (older Safari, some mobile browsers).
 */
async function diskSink(name: string): Promise<Sink | null> {
  try {
    const root = await navigator.storage?.getDirectory?.();
    if (!root) return null;
    const file = await root.getFileHandle(`nearby-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, { create: true });
    const handle = file as unknown as { createWritable?: () => Promise<{ write: (c: ArrayBuffer) => Promise<void>; close: () => Promise<void>; abort: () => Promise<void> }>; getFile: () => Promise<File> };
    if (!handle.createWritable) {
      await root.removeEntry(file.name).catch(() => undefined);
      return null;
    }
    const writable = await handle.createWritable();
    return {
      write: (c) => writable.write(c),
      close: async () => {
        await writable.close();
        const saved = await handle.getFile();
        // The file stays on disk; the browser reads it from there when saving.
        setTimeout(() => void root.removeEntry(file.name).catch(() => undefined), 10 * 60_000);
        return saved.slice(0, saved.size, saved.type) as Blob;
      },
      abort: async () => {
        await writable.abort().catch(() => undefined);
        await root.removeEntry(file.name).catch(() => undefined);
      },
    };
  } catch {
    void name;
    return null;
  }
}


export type NearbyApi = {
  peers: Peer[];
  offline: Peer[];
  relay: boolean | null;
  transfers: Transfer[];
  error: string | null;
  sendFile: (peer: Peer, file: File) => Promise<void>;
  accept: (id: string) => Promise<void>;
  decline: (id: string) => void;
  retry: (t: Transfer) => void;
  cancel: (id: string) => void;
  sendText: (peer: Peer, text: string) => Promise<void>;
  history: HistoryItem[];
  clearHistory: () => void;
};

export type HistoryItem = { id: string; peerName: string; dir: "send" | "receive"; name: string; size: number; state: Transfer["state"]; at: number; kind?: "file" | "text"; text?: string };
const Ctx = createContext<NearbyApi | null>(null);

export function useNearby(): NearbyApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useNearby must be used inside NearbyProvider");
  return v;
}

export function NearbyProvider({ children }: { children: ReactNode }) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [offline, setOffline] = useState<Peer[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const router = useRouter();
  const speedRef = useRef(new Map<string, { t: number; b: number }>());
  const ringers = useRef(new Map<string, ReturnType<typeof setInterval>>());
  const [relay, setRelay] = useState<boolean | null>(null);
  const iceRef = useRef<RTCIceServer[]>(FALLBACK_ICE);
  const iceAt = useRef(0);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const prevStates = useRef(new Map<string, Transfer["state"]>());
  const sessions = useRef(new Map<string, Session>());
  const peersRef = useRef<Peer[]>([]);
  const after = useRef(0);
  const transfersRef = useRef<Transfer[]>([]);
  const paused = useRef(new Map<string, Paused>());
  const resumeTries = useRef(new Map<string, number>());
  const dropRef = useRef<(id: string, session: Session, dir: "send" | "receive") => void>(() => undefined);
  const resumeRef = useRef<(id: string) => void>(() => undefined);
  const acceptRef = useRef<(id: string) => void>(() => undefined);
  const declineRef = useRef<(id: string) => void>(() => undefined);

  useEffect(() => {
    transfersRef.current = transfers;
    for (const t of transfers) {
      const before = prevStates.current.get(t.id);
      if (before !== t.state) {
        prevStates.current.set(t.id, t.state);
        if (["done", "failed", "declined", "cancelled"].includes(t.state)) rememberRef.current(t);
        if (before !== undefined || t.state === "failed") {
          if (t.state === "done" && t.kind === "text") {
            if (t.dir === "send") {
              playSound("sent");
              toast.success(`Message sent to ${t.peerName}`);
            } else {
              playSound("message");
              showSystemNotification(`${t.peerName} sent you a message`, t.text ?? "", undefined);
              toast(`${t.peerName} sent you a message`, {
                description: (t.text ?? "").slice(0, 240),
                duration: 30_000,
                action: { label: "Copy", onClick: () => void navigator.clipboard?.writeText(t.text ?? "").then(() => toast.success("Copied")).catch(() => undefined) },
              });
            }
          } else if (t.state === "done") {
            playSound(t.dir === "send" ? "sent" : "done");
            toast.success(t.dir === "send" ? `Sent ${t.name} to ${t.peerName}` : `Received ${t.name} from ${t.peerName}`);
          } else if (t.state === "failed") {
            toast.dismiss(`nearby-${t.id}`);
            playSound("alert");
            toast.error(`${t.dir === "send" ? "Could not send" : "Could not receive"} ${t.name}`, { description: t.error });
          } else if (t.state === "declined" && t.dir === "send") {
            playSound("alert");
            toast.info(`${t.peerName} declined ${t.name}`);
          }
        }
      }
    }
  }, [transfers]);

  const rememberRef = useRef<(t: Transfer) => void>(() => undefined);
  rememberRef.current = (t) => {
    const item: HistoryItem = { id: t.id, peerName: t.peerName, dir: t.dir, name: t.name, size: t.size, state: t.state, at: Date.now(), kind: t.kind, text: t.text?.slice(0, 500) };
    setHistory((h) => {
      const next = [item, ...h.filter((x) => x.id !== item.id)].slice(0, 40);
      try { localStorage.setItem("pin-nearby-history", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pin-nearby-history");
      if (raw) setHistory(JSON.parse(raw) as HistoryItem[]);
    } catch { /* ignore */ }
  }, []);
  const clearHistory = useCallback(() => {
    setHistory([]);
    try { localStorage.removeItem("pin-nearby-history"); } catch { /* ignore */ }
  }, []);

  const patch = useCallback((id: string, change: Partial<Transfer>) => {
    setTransfers((list) => list.map((t) => (t.id === id ? { ...t, ...change } : t)));
  }, []);

  const progress = useCallback((id: string, done: number) => {
    const now = performance.now();
    const last = speedRef.current.get(id);
    if (!last) {
      speedRef.current.set(id, { t: now, b: done });
      patch(id, { done });
      return;
    }
    if (now - last.t < 400) return;
    const speed = ((done - last.b) / (now - last.t)) * 1000;
    speedRef.current.set(id, { t: now, b: done });
    patch(id, { done, speed });
  }, [patch]);

  const signal = useCallback(async (to: string, kind: string, id: string, data: unknown) => {
    await nearbySend({ data: { to, kind, payload: JSON.stringify({ sid: id, data }) } });
  }, []);

  const loadIce = useCallback(async () => {
    if (Date.now() - iceAt.current < 30 * 60_000) return;
    try {
      const res = await nearbyIce();
      iceRef.current = res.iceServers as RTCIceServer[];
      iceAt.current = Date.now();
      setRelay(res.relay);
    } catch {
      /* keep the public STUN fallback so same-network transfers still work */
    }
  }, []);

  const makePc = useCallback(
    (id: string, peerId: string): Session => {
      const pc = new RTCPeerConnection({ iceServers: iceRef.current });
      const session: Session = { pc, queue: [], remoteSet: false };
      pc.onicecandidate = (e) => {
        if (e.candidate) void signal(peerId, "ice", id, e.candidate.toJSON()).catch(() => undefined);
      };
      session.timer = setTimeout(() => {
        if (pc.connectionState !== "connected") {
          setTransfers((l) => l.map((t) => (t.id === id && (t.state === "waiting" || t.state === "pending") && !session.dc?.readyState?.startsWith("open") ? { ...t, state: "failed", error: "Could not connect. Check both internet connections and try again.", resumable: t.dir === "send" && !!t.file && t.done > 0 } : t)));
        }
      }, CONNECT_TIMEOUT_MS);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") clearTimeout(session.timer);
        if (pc.connectionState === "disconnected") {
          // Brief network blips often heal on their own; nudge ICE to look for a new path.
          try { pc.restartIce(); } catch { /* ignore */ }
        }
        if (pc.connectionState === "failed") {
          const live = transfersRef.current.find((t) => t.id === id);
          if (live?.state === "active") {
            dropRef.current(id, session, live.dir);
          } else {
            setTransfers((l) => l.map((t) => (t.id === id && t.state !== "done" && t.state !== "declined" && t.state !== "cancelled" ? { ...t, state: "failed", error: "Connection lost. Try again." } : t)));
          }
        }
      };
      sessions.current.set(id, session);
      return session;
    },
    [signal],
  );

  const announce = useCallback((id: string, name: string, size: number) => {
    const t = transfersRef.current.find((x) => x.id === id);
    const who = t?.peerName ?? "A teammate";
    playSound("file");
    showSystemNotification(`${who} wants to send a file`, `${name} (${fmt(size)})`, () => acceptRef.current(id));
    toast(`${who} wants to send you a file`, {
      id: `nearby-${id}`,
      description: `${name} · ${fmt(size)} · code ${pairCode(id)}`,
      duration: 60_000,
      action: { label: "Accept", onClick: () => acceptRef.current(id) },
      cancel: { label: "Decline", onClick: () => declineRef.current(id) },
    });
  }, []);

  const wireChannel = useCallback(
    (id: string, session: Session, dc: RTCDataChannel, dir: "send" | "receive") => {
      session.dc = dc;
      dc.binaryType = "arraybuffer";
      dc.bufferedAmountLowThreshold = HIGH_WATER / 2;
      session.received ??= 0;

      const stream = async (from: number) => {
        const file = session.file!;
        let offset = from;
        patch(id, { state: "active", note: undefined, error: undefined, resumable: false, done: from });
        while (offset < file.size) {
          if (dc.readyState !== "open") throw new Error("Connection closed.");
          if (dc.bufferedAmount > HIGH_WATER) {
            await new Promise<void>((r) => dc.addEventListener("bufferedamountlow", () => r(), { once: true }));
          }
          const buf = await file.slice(offset, offset + CHUNK).arrayBuffer();
          dc.send(buf);
          offset += buf.byteLength;
          progress(id, offset);
        }
        dc.send(JSON.stringify({ t: "done" }));
        session.finished = true;
        resumeTries.current.delete(id);
        patch(id, { state: "done", done: file.size });
        // Let the last bytes drain before closing.
        setTimeout(() => session.pc.close(), 3000);
      };

      dc.onopen = () => {
        if (dir === "send" && session.text !== undefined) {
          dc.send(JSON.stringify({ t: "text", body: session.text }));
          patch(id, { state: "done", done: session.text.length });
          setTimeout(() => session.pc.close(), 2000);
          return;
        }
        if (dir === "send" && session.file) {
          const f = session.file;
          dc.send(JSON.stringify({ t: "meta", name: f.name, size: f.size, mime: f.type || "application/octet-stream" }));
        }
      };
      dc.onmessage = async (event) => {
        try {
          if (typeof event.data === "string") {
            const msg = JSON.parse(event.data) as { t: string; name?: string; size?: number; mime?: string; body?: string; offset?: number };
            if (msg.t === "text" && dir === "receive") {
              const body = String(msg.body ?? "").slice(0, 8000);
              patch(id, { name: "Message", kind: "text", text: body, size: body.length, done: body.length, state: "done" });
              setTimeout(() => session.pc.close(), 1500);
              return;
            }
            if (msg.t === "meta" && dir === "receive") {
              const incoming = { name: String(msg.name ?? "file"), size: Number(msg.size ?? 0), mime: String(msg.mime ?? "") };
              if (session.resumed && session.meta && session.sink && session.meta.name === incoming.name && session.meta.size === incoming.size) {
                // Same file again after a dropped connection: carry on without asking again.
                patch(id, { state: "active", note: undefined, error: undefined, done: session.received ?? 0 });
                dc.send(JSON.stringify({ t: "accept", offset: session.received ?? 0 }));
                return;
              }
              if (session.resumed) {
                void session.sink?.abort?.();
                session.sink = undefined;
                session.resumed = false;
                session.received = 0;
              }
              session.meta = incoming;
              patch(id, { name: session.meta.name, size: session.meta.size, state: "pending", note: undefined });
              announce(id, session.meta.name, session.meta.size);
            } else if (msg.t === "accept" && dir === "send") {
              const size = session.file?.size ?? 0;
              const from = Number.isInteger(msg.offset) && (msg.offset as number) > 0 && (msg.offset as number) <= size ? (msg.offset as number) : 0;
              await stream(from);
            } else if (msg.t === "reject" && dir === "send") {
              patch(id, { state: "declined" });
            } else if (msg.t === "done" && dir === "receive") {
              session.finished = true;
              paused.current.delete(id);
              const blob = await session.sink?.close();
              if (blob && session.meta) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = session.meta.name;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 60_000);
              }
              patch(id, { state: "done", done: session.meta?.size ?? session.received ?? 0, blob: blob ?? undefined });
              if (blob && session.meta && getAutoSave()) {
                const name = session.meta.name;
                void saveToDrive(blob, name, "Received files")
                  .then((saved) => {
                    patch(id, { drive: saved.link });
                    toast.success(`${name} saved to your Google Drive`, { action: { label: "Copy share link", onClick: () => void shareDriveFile(saved.id) } });
                  })
                  .catch((e) => toast.error(e instanceof Error ? e.message : "Could not save to Google Drive."));
              }
              session.pc.close();
            }
            return;
          }
          const chunk = event.data as ArrayBuffer;
          session.received = (session.received ?? 0) + chunk.byteLength;
          await session.sink?.write(chunk);
          progress(id, session.received);
        } catch (err) {
          void session.sink?.abort?.();
          patch(id, { state: "failed", error: err instanceof Error ? err.message : "Transfer failed." });
        }
      };
      dc.onclose = () => dropRef.current(id, session, dir);
    },
    [patch, progress, announce],
  );

  /** Opens a fresh connection for a transfer: a new one, or the same one picking up again after a drop. */
  const openSession = useCallback(
    async (id: string, peer: Peer, payload: { file?: File; text?: string }, resumed: boolean) => {
      try {
        await loadIce();
        const session = makePc(id, peer.userId);
        const answerTimer = setTimeout(() => {
          setTransfers((l) => l.map((t) => (t.id === id && t.state === "waiting" ? { ...t, state: "failed", error: "No response. They may have closed the page.", resumable: resumed } : t)));
          session.pc.close();
        }, ANSWER_TIMEOUT_MS);
        session.pc.addEventListener("connectionstatechange", () => {
          if (session.pc.connectionState === "connected") clearTimeout(answerTimer);
        });
        session.file = payload.file;
        session.text = payload.text;
        const dc = session.pc.createDataChannel("file", { ordered: true });
        wireChannel(id, session, dc, "send");
        const offer = await session.pc.createOffer();
        await session.pc.setLocalDescription(offer);
        await signal(peer.userId, "offer", id, session.pc.localDescription);
      } catch (err) {
        patch(id, { state: "failed", error: err instanceof Error ? err.message : "Could not start.", resumable: resumed });
      }
    },
    [loadIce, makePc, patch, signal, wireChannel],
  );

  const startSend = useCallback(
    async (peer: Peer, payload: { file?: File; text?: string }) => {
      const id = sid();
      const file = payload.file;
      const isText = payload.text !== undefined;
      setTransfers((l) => [
        {
          id,
          peerId: peer.userId,
          peerName: peer.name,
          dir: "send",
          name: isText ? "Message" : file!.name,
          size: isText ? payload.text!.length : file!.size,
          done: 0,
          state: "waiting",
          file,
          kind: isText ? "text" : "file",
          text: payload.text,
          at: Date.now(),
        },
        ...l,
      ]);
      await openSession(id, peer, payload, false);
    },
    [openSession],
  );

  /** Reconnects a send that dropped part-way; the receiver tells us how much it already has. */
  const resume = useCallback(
    async (id: string) => {
      const t = transfersRef.current.find((x) => x.id === id);
      if (!t || t.dir !== "send" || !t.file) return;
      const old = sessions.current.get(id);
      sessions.current.delete(id);
      clearTimeout(old?.timer);
      old?.pc.close();
      patch(id, { state: "waiting", error: undefined, resumable: false, note: "Reconnecting…" });
      const peer = peersRef.current.find((p) => p.userId === t.peerId) ?? { userId: t.peerId, name: t.peerName };
      await openSession(id, peer, { file: t.file }, true);
    },
    [openSession, patch],
  );
  resumeRef.current = (id) => void resume(id);

  /** Keeps what a receiver already has so the sender can carry on instead of starting over. */
  const pauseReceive = useCallback(
    (id: string, session: Session, peerId: string) => {
      if (!session.sink || !session.meta || session.finished || paused.current.has(id)) return false;
      const sink = session.sink;
      const timer = setTimeout(() => {
        if (!paused.current.delete(id)) return;
        void sink.abort?.();
        patch(id, { state: "failed", error: "Transfer expired. Ask them to send it again.", note: undefined, resumable: false });
      }, PAUSE_KEEP_MS);
      paused.current.set(id, { meta: session.meta, sink, received: session.received ?? 0, peerId, timer });
      return true;
    },
    [patch],
  );

  const dropPaused = useCallback((id: string) => {
    const p = paused.current.get(id);
    if (!p) return;
    clearTimeout(p.timer);
    paused.current.delete(id);
    void p.sink.abort?.();
  }, []);

  dropRef.current = (id, session, dir) => {
    const t = transfersRef.current.find((x) => x.id === id);
    if (!t || session.finished || sessions.current.get(id) !== session) return;
    if (t.state !== "active" && t.state !== "waiting") return;
    if (t.state === "active" && dir === "receive" && pauseReceive(id, session, t.peerId)) {
      patch(id, { state: "waiting", note: "Connection dropped. Waiting for the sender to reconnect…", error: undefined });
      return;
    }
    if (t.state === "active" && dir === "send" && t.file && t.done > 0) {
      const tries = resumeTries.current.get(id) ?? 0;
      if (tries < RESUME_TRIES) {
        resumeTries.current.set(id, tries + 1);
        patch(id, { state: "waiting", note: `Connection dropped. Reconnecting (try ${tries + 1} of ${RESUME_TRIES})…`, error: undefined });
        setTimeout(() => resumeRef.current(id), 1500 * (tries + 1));
        return;
      }
      patch(id, { state: "failed", error: "Connection lost. Resume when both of you are back online.", note: undefined, resumable: true });
      return;
    }
    patch(id, { state: "failed", error: "Connection closed.", note: undefined });
  };

  const sendFile = useCallback((peer: Peer, file: File) => startSend(peer, { file }), [startSend]);
  const sendText = useCallback((peer: Peer, text: string) => startSend(peer, { text: text.slice(0, 8000) }), [startSend]);

  const cancel = useCallback((id: string) => {
    toast.dismiss(`nearby-${id}`);
    const session = sessions.current.get(id);
    try { session?.dc?.send(JSON.stringify({ t: "reject" })); } catch { /* ignore */ }
    session?.pc.close();
    clearTimeout(session?.timer);
    resumeTries.current.delete(id);
    dropPaused(id);
    patch(id, { state: "cancelled", note: undefined, resumable: false });
  }, [patch, dropPaused]);

  const flushQueue = async (session: Session) => {
    session.remoteSet = true;
    for (const c of session.queue.splice(0)) await session.pc.addIceCandidate(c).catch(() => undefined);
  };

  const handleSignal = useCallback(
    async (s: { from: string; kind: string; payload: string }) => {
      let parsed: { sid: string; data: any };
      try {
        parsed = JSON.parse(s.payload);
      } catch {
        return;
      }
      const id = parsed.sid;
      if (s.kind === "offer") {
        const peer = peersRef.current.find((p) => p.userId === s.from);
        const known = transfersRef.current.find((t) => t.id === id);
        if (known && known.peerId !== s.from) return; // somebody else's id: never let it hijack a transfer
        const old = sessions.current.get(id);
        if (old) {
          // The sender came back before we noticed the old connection die: keep what we have.
          if (known) pauseReceive(id, old, s.from);
          sessions.current.delete(id);
          clearTimeout(old.timer);
          old.pc.close();
        }
        const keep = paused.current.get(id);
        if (keep && keep.peerId === s.from && known) {
          clearTimeout(keep.timer);
          paused.current.delete(id);
        } else {
          if (keep) dropPaused(id);
          setTransfers((l) => [{ id, peerId: s.from, peerName: peer?.name ?? "A teammate", dir: "receive", name: "Incoming file", size: 0, done: 0, state: "waiting" }, ...l.filter((t) => t.id !== id)]);
        }
        await loadIce();
        const session = makePc(id, s.from);
        if (keep && keep.peerId === s.from && known) {
          session.meta = keep.meta;
          session.sink = keep.sink;
          session.received = keep.received;
          session.resumed = true;
        }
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
        if (session.remoteSet) await session.pc.addIceCandidate(parsed.data).catch(() => undefined);
        else session.queue.push(parsed.data);
      }
    },
    [loadIce, makePc, signal, wireChannel, pauseReceive, dropPaused],
  );

  // Ringing: an incoming meeting call shows a pop-up and repeats the ring tone until answered.
  const ring = useCallback((call: { id: string; from: string; title: string }) => {
    if (ringers.current.has(call.id)) return;
    const stop = () => {
      const timer = ringers.current.get(call.id);
      if (timer) clearInterval(timer);
      ringers.current.set(call.id, 0 as unknown as ReturnType<typeof setInterval>);
      toast.dismiss(`call-${call.id}`);
    };
    playSound("ring");
    const timer = setInterval(() => playSound("ring"), 3000);
    ringers.current.set(call.id, timer);
    setTimeout(stop, 40_000);
    showSystemNotification(`${call.from} is calling`, call.title, () => void router.navigate({ to: "/meet/$code", params: { code: call.id }, search: { audio: undefined } }));
    toast(`${call.from} is calling`, {
      id: `call-${call.id}`,
      description: call.title,
      duration: 40_000,
      action: { label: "Join", onClick: () => { stop(); void router.navigate({ to: "/meet/$code", params: { code: call.id }, search: { audio: undefined } }); } },
      cancel: { label: "Decline", onClick: () => { stop(); void declineCall({ data: { id: call.id } }).catch(() => undefined); } },
      onDismiss: stop,
    });
  }, [router]);

  // Poll for people on the same network and for connection messages.
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const busy = () => [...sessions.current.values()].some((s) => s.pc.connectionState === "connecting" || s.pc.connectionState === "new");
    const tick = async () => {
      try {
        const res = await nearbyPoll({ data: { after: after.current } });
        if (stop) return;
        const all = [...res.people, ...res.offline];
        peersRef.current = all;
        setPeers(res.people);
        setOffline(res.offline);
        for (const call of res.calls ?? []) ring(call);
        setError(null);
        for (const s of res.signals) {
          after.current = Math.max(after.current, s.id);
          await handleSignal(s);
        }
      } catch (err) {
        if (!stop) setError(err instanceof Error ? err.message : "Lost connection to the server.");
      }
      if (!stop) timer = setTimeout(tick, document.hidden ? 5000 : busy() ? 600 : 3000);
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [handleSignal, ring]);

  useEffect(() => {
    void loadIce();
  }, [loadIce]);

  // Keep the screen awake and warn before leaving while a transfer is running.
  const running = transfers.some((t) => t.state === "active" || (t.dir === "send" && t.state === "waiting"));
  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    void nav.wakeLock?.request("screen").then((l) => { wake.current = l; }).catch(() => undefined);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void wake.current?.release().catch(() => undefined);
      wake.current = null;
    };
  }, [running]);

  useEffect(
    () => () => {
      for (const s of sessions.current.values()) s.pc.close();
      sessions.current.clear();
      for (const p of paused.current.values()) { clearTimeout(p.timer); void p.sink.abort?.(); }
      paused.current.clear();
    },
    [],
  );

  const accept = useCallback(async (id: string) => {
    const session = sessions.current.get(id);
    const meta = session?.meta;
    if (!session?.dc || !meta) return;
    try {
      const w = window as unknown as { showSaveFilePicker?: (o: unknown) => Promise<any> };
      if (w.showSaveFilePicker && !getAutoSave()) {
        const handle = await w.showSaveFilePicker({ suggestedName: meta.name });
        const writable = await handle.createWritable();
        session.sink = { write: (c) => writable.write(c), close: async () => (await writable.close(), null), abort: async () => { await writable.abort?.().catch(() => undefined); } };
      } else {
        session.sink = (await diskSink(meta.name)) ?? undefined;
        if (!session.sink) {
          if (meta.size > MEMORY_LIMIT) {
            toast.error("This browser cannot receive a file this large. Use Chrome or Edge on a computer.");
            return;
          }
          const parts: ArrayBuffer[] = [];
          session.sink = { write: (c) => void parts.push(c), close: async () => new Blob(parts, { type: meta.mime }) };
        }
      }
    } catch {
      return; // the person cancelled the save dialog; keep the request pending
    }
    toast.dismiss(`nearby-${id}`);
    patch(id, { state: "active" });
    session.dc.send(JSON.stringify({ t: "accept" }));
  }, [patch]);

  const decline = useCallback((id: string) => {
    toast.dismiss(`nearby-${id}`);
    const session = sessions.current.get(id);
    try { session?.dc?.send(JSON.stringify({ t: "reject" })); } catch { /* channel already closed */ }
    session?.pc.close();
    dropPaused(id);
    patch(id, { state: "declined" });
  }, [patch, dropPaused]);

  acceptRef.current = (id) => void accept(id);
  declineRef.current = decline;

  const retry = (t: Transfer) => {
    if (t.dir === "send" && t.resumable && t.file) {
      resumeTries.current.set(t.id, 0);
      void resume(t.id);
      return;
    }
    const peer = peersRef.current.find((p) => p.userId === t.peerId) ?? { userId: t.peerId, name: t.peerName };
    sessions.current.get(t.id)?.pc.close();
    setTransfers((l) => l.filter((x) => x.id !== t.id));
    if (t.kind === "text" && t.text !== undefined) void sendText(peer, t.text);
    else if (t.file) void sendFile(peer, t.file);
  };


  const api = useMemo<NearbyApi>(
    () => ({ peers, offline, relay, transfers, error, sendFile, sendText, accept, decline, retry, cancel, history, clearHistory }),
    // retry is recreated each render but only reads refs and stable callbacks
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [peers, offline, relay, transfers, error, sendFile, sendText, accept, decline, cancel, history, clearHistory],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
