import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { playSound, showSystemNotification } from "@/lib/sound";
import { nearbyIce, nearbyPoll, nearbySend } from "@/server/fns";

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
  state: "waiting" | "pending" | "active" | "done" | "failed" | "declined";
  error?: string;
  file?: File;
};
type Session = {
  pc: RTCPeerConnection;
  dc?: RTCDataChannel;
  queue: RTCIceCandidateInit[];
  remoteSet: boolean;
  file?: File;
  sink?: { write: (c: ArrayBuffer) => Promise<void> | void; close: () => Promise<Blob | null> };
  meta?: { name: string; size: number; mime: string };
  asked?: boolean;
  timer?: ReturnType<typeof setTimeout>;
};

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
};
const Ctx = createContext<NearbyApi | null>(null);

export function useNearby(): NearbyApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useNearby must be used inside NearbyProvider");
  return v;
}

export function NearbyProvider({ children }: { children: ReactNode }) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [offline, setOffline] = useState<Peer[]>([]);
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
  const acceptRef = useRef<(id: string) => void>(() => undefined);
  const declineRef = useRef<(id: string) => void>(() => undefined);

  useEffect(() => {
    transfersRef.current = transfers;
    for (const t of transfers) {
      const before = prevStates.current.get(t.id);
      if (before !== t.state) {
        prevStates.current.set(t.id, t.state);
        if (before !== undefined || t.state === "failed") {
          if (t.state === "done") {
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

  const patch = useCallback((id: string, change: Partial<Transfer>) => {
    setTransfers((list) => list.map((t) => (t.id === id ? { ...t, ...change } : t)));
  }, []);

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
          setTransfers((l) => l.map((t) => (t.id === id && (t.state === "waiting" || t.state === "pending") && !session.dc?.readyState?.startsWith("open") ? { ...t, state: "failed", error: "Could not connect. Check both internet connections and try again." } : t)));
        }
      }, CONNECT_TIMEOUT_MS);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") clearTimeout(session.timer);
        if (pc.connectionState === "disconnected") {
          // Brief network blips often heal on their own; nudge ICE to look for a new path.
          try { pc.restartIce(); } catch { /* ignore */ }
        }
        if (pc.connectionState === "failed") {
          setTransfers((l) => l.map((t) => (t.id === id && t.state !== "done" && t.state !== "declined" ? { ...t, state: "failed", error: "Connection lost. Try again." } : t)));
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
      description: `${name} · ${fmt(size)}`,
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
      let received = 0;

      const stream = async () => {
        const file = session.file!;
        let offset = 0;
        patch(id, { state: "active" });
        while (offset < file.size) {
          if (dc.readyState !== "open") throw new Error("Connection closed.");
          if (dc.bufferedAmount > HIGH_WATER) {
            await new Promise<void>((r) => dc.addEventListener("bufferedamountlow", () => r(), { once: true }));
          }
          const buf = await file.slice(offset, offset + CHUNK).arrayBuffer();
          dc.send(buf);
          offset += buf.byteLength;
          patch(id, { done: offset });
        }
        dc.send(JSON.stringify({ t: "done" }));
        patch(id, { state: "done", done: file.size });
        // Let the last bytes drain before closing.
        setTimeout(() => session.pc.close(), 3000);
      };

      dc.onopen = () => {
        if (dir === "send" && session.file) {
          const f = session.file;
          dc.send(JSON.stringify({ t: "meta", name: f.name, size: f.size, mime: f.type || "application/octet-stream" }));
        }
      };
      dc.onmessage = async (event) => {
        try {
          if (typeof event.data === "string") {
            const msg = JSON.parse(event.data) as { t: string; name?: string; size?: number; mime?: string };
            if (msg.t === "meta" && dir === "receive") {
              session.meta = { name: String(msg.name ?? "file"), size: Number(msg.size ?? 0), mime: String(msg.mime ?? "") };
              patch(id, { name: session.meta.name, size: session.meta.size, state: "pending" });
              announce(id, session.meta.name, session.meta.size);
            } else if (msg.t === "accept" && dir === "send") {
              await stream();
            } else if (msg.t === "reject" && dir === "send") {
              patch(id, { state: "declined" });
            } else if (msg.t === "done" && dir === "receive") {
              const blob = await session.sink?.close();
              if (blob && session.meta) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = session.meta.name;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 60_000);
              }
              patch(id, { state: "done", done: session.meta?.size ?? received });
              session.pc.close();
            }
            return;
          }
          const chunk = event.data as ArrayBuffer;
          received += chunk.byteLength;
          await session.sink?.write(chunk);
          patch(id, { done: received });
        } catch (err) {
          patch(id, { state: "failed", error: err instanceof Error ? err.message : "Transfer failed." });
        }
      };
      dc.onclose = () => {
        setTransfers((list) =>
          list.map((t) => (t.id === id && (t.state === "active" || t.state === "waiting") ? { ...t, state: "failed", error: "Connection closed." } : t)),
        );
      };
    },
    [patch, announce],
  );

  const sendFile = useCallback(
    async (peer: Peer, file: File) => {
      const id = sid();
      setTransfers((l) => [{ id, peerId: peer.userId, peerName: peer.name, dir: "send", name: file.name, size: file.size, done: 0, state: "waiting", file }, ...l]);
      try {
        await loadIce();
        const session = makePc(id, peer.userId);
        const answerTimer = setTimeout(() => {
          setTransfers((l) => l.map((t) => (t.id === id && t.state === "waiting" ? { ...t, state: "failed", error: "No response. They may have closed the page." } : t)));
          session.pc.close();
        }, ANSWER_TIMEOUT_MS);
        session.pc.addEventListener("connectionstatechange", () => {
          if (session.pc.connectionState === "connected") clearTimeout(answerTimer);
        });
        session.file = file;
        const dc = session.pc.createDataChannel("file", { ordered: true });
        wireChannel(id, session, dc, "send");
        const offer = await session.pc.createOffer();
        await session.pc.setLocalDescription(offer);
        await signal(peer.userId, "offer", id, session.pc.localDescription);
      } catch (err) {
        patch(id, { state: "failed", error: err instanceof Error ? err.message : "Could not start." });
      }
    },
    [loadIce, makePc, patch, signal, wireChannel],
  );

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
        setTransfers((l) => [{ id, peerId: s.from, peerName: peer?.name ?? "A teammate", dir: "receive", name: "Incoming file", size: 0, done: 0, state: "waiting" }, ...l]);
        await loadIce();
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
        if (session.remoteSet) await session.pc.addIceCandidate(parsed.data).catch(() => undefined);
        else session.queue.push(parsed.data);
      }
    },
    [loadIce, makePc, signal, wireChannel],
  );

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
  }, [handleSignal]);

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
    },
    [],
  );

  const accept = useCallback(async (id: string) => {
    const session = sessions.current.get(id);
    const meta = session?.meta;
    if (!session?.dc || !meta) return;
    try {
      const w = window as unknown as { showSaveFilePicker?: (o: unknown) => Promise<any> };
      if (w.showSaveFilePicker) {
        const handle = await w.showSaveFilePicker({ suggestedName: meta.name });
        const writable = await handle.createWritable();
        session.sink = { write: (c) => writable.write(c), close: async () => (await writable.close(), null) };
      } else {
        const parts: ArrayBuffer[] = [];
        session.sink = { write: (c) => void parts.push(c), close: async () => new Blob(parts, { type: meta.mime }) };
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
    patch(id, { state: "declined" });
  }, [patch]);

  acceptRef.current = (id) => void accept(id);
  declineRef.current = decline;

  const retry = (t: Transfer) => {
    const peer = peersRef.current.find((p) => p.userId === t.peerId) ?? { userId: t.peerId, name: t.peerName };
    sessions.current.get(t.id)?.pc.close();
    setTransfers((l) => l.filter((x) => x.id !== t.id));
    if (t.file) void sendFile(peer, t.file);
  };


  const api = useMemo<NearbyApi>(
    () => ({ peers, offline, relay, transfers, error, sendFile, accept, decline, retry }),
    // retry is recreated each render but only reads refs and stable callbacks
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [peers, offline, relay, transfers, error, sendFile, accept, decline],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
