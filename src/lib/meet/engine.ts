import { useCallback, useEffect, useRef, useState } from "react";
import { meetLeave, meetPoll, meetSend, nearbyIce } from "@/server/fns";
import { playSound } from "@/lib/sound";

export type PeerState = { mic: boolean; cam: boolean; screen: boolean; hand: boolean };
export type Quality = "unknown" | "good" | "fair" | "poor";
export type Remote = { userId: string; name: string; stream: MediaStream | null; state: PeerState; connected: boolean; quality: Quality };
export type ChatLine = { id: string; from: string; name: string; text: string; at: number; mine: boolean };
export type LocalMedia = { audio?: MediaStreamTrack; camera?: MediaStreamTrack; screen?: MediaStreamTrack };

type Conn = {
  pc: RTCPeerConnection;
  sid: string;
  dc?: RTCDataChannel;
  queue: RTCIceCandidateInit[];
  remoteSet: boolean;
  dead: boolean;
  initiator: boolean;
  startedAt: number;
  restartTimer?: ReturnType<typeof setTimeout>;
  restarts: number;
  lastStats?: { at: number; lost: number; received: number };
  quality: Quality;
  better: number;
};

const FALLBACK_ICE: RTCIceServer[] = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
const OFF: PeerState = { mic: false, cam: false, screen: false, hand: false };

/**
 * Mesh WebRTC meeting engine. Everyone connects to everyone (good for ~8 people).
 * The person with the smaller user id makes the offer, so two people never
 * offer at the same time. A small data channel carries mute/camera/screen state,
 * raised hands and in-meeting chat.
 */
export function useMeeting(opts: {
  code: string;
  meId: string;
  active: boolean;
  media: React.MutableRefObject<LocalMedia>;
  state: React.MutableRefObject<PeerState>;
}) {
  const { code, meId, active, media, state } = opts;
  const [remotes, setRemotes] = useState<Remote[]>([]);
  const [title, setTitle] = useState("");
  const [hostId, setHostId] = useState("");
  const [status, setStatus] = useState<"connecting" | "live" | "reconnecting" | "ended" | "full">("connecting");
  const [chat, setChat] = useState<ChatLine[]>([]);
  const conns = useRef(new Map<string, Conn>());
  const info = useRef(new Map<string, Remote>());
  const missing = useRef(new Map<string, number>());
  const iceRef = useRef<RTCIceServer[]>(FALLBACK_ICE);
  const iceReady = useRef<Promise<void>>(Promise.resolve());
  const after = useRef(0);
  const knownPeers = useRef(new Set<string>());
  const firstPoll = useRef(true);

  const publish = useCallback(() => setRemotes([...info.current.values()]), []);
  const patchRemote = useCallback(
    (userId: string, change: Partial<Remote>) => {
      const cur = info.current.get(userId);
      if (!cur) return;
      info.current.set(userId, { ...cur, ...change });
      publish();
    },
    [publish],
  );

  const outgoingVideo = () => media.current.screen ?? media.current.camera ?? null;

  const attachLocal = useCallback(
    (conn: Conn) => {
      for (const t of conn.pc.getTransceivers()) {
        const kind = t.receiver.track?.kind;
        if (kind === "audio") {
          void t.sender.replaceTrack(media.current.audio ?? null).catch(() => undefined);
          t.direction = "sendrecv";
        } else if (kind === "video") {
          void t.sender.replaceTrack(outgoingVideo()).catch(() => undefined);
          t.direction = "sendrecv";
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [media],
  );

  /** Swap the picture we send (camera <-> screen) on every connection without renegotiating. */
  const refreshOutgoing = useCallback(() => {
    for (const conn of conns.current.values()) {
      for (const t of conn.pc.getTransceivers()) {
        if (t.receiver.track?.kind === "video") void t.sender.replaceTrack(outgoingVideo()).catch(() => undefined);
        if (t.receiver.track?.kind === "audio") void t.sender.replaceTrack(media.current.audio ?? null).catch(() => undefined);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media]);

  const broadcastState = useCallback(() => {
    const msg = JSON.stringify({ t: "state", ...state.current });
    for (const conn of conns.current.values()) if (conn.dc?.readyState === "open") conn.dc.send(msg);
  }, [state]);

  const sendChat = useCallback(
    (text: string, name: string) => {
      const body = text.trim().slice(0, 2000);
      if (!body) return;
      const line: ChatLine = { id: crypto.randomUUID(), from: meId, name, text: body, at: Date.now(), mine: true };
      setChat((c) => [...c, line].slice(-200));
      const msg = JSON.stringify({ t: "chat", id: line.id, name, text: body });
      for (const conn of conns.current.values()) if (conn.dc?.readyState === "open") conn.dc.send(msg);
    },
    [meId],
  );

  const signal = useCallback(
    async (to: string, kind: string, sid: string, data: unknown) => {
      await meetSend({ data: { id: code, to, kind, payload: JSON.stringify({ sid, data }) } });
    },
    [code],
  );

  const wireDc = useCallback(
    (peerId: string, dc: RTCDataChannel) => {
      const conn = conns.current.get(peerId);
      if (conn) conn.dc = dc;
      dc.onopen = () => dc.send(JSON.stringify({ t: "state", ...state.current }));
      dc.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as { t: string; mic?: boolean; cam?: boolean; screen?: boolean; hand?: boolean; id?: string; name?: string; text?: string };
          if (msg.t === "state") {
            const prev = info.current.get(peerId)?.state;
            const next = { mic: Boolean(msg.mic), cam: Boolean(msg.cam), screen: Boolean(msg.screen), hand: Boolean(msg.hand) };
            patchRemote(peerId, { state: next });
            if (next.hand && !prev?.hand) playSound("notify");
          } else if (msg.t === "chat" && msg.text) {
            setChat((c) => [...c, { id: msg.id ?? crypto.randomUUID(), from: peerId, name: msg.name ?? "Guest", text: String(msg.text).slice(0, 2000), at: Date.now(), mine: false }].slice(-200));
            playSound("message");
          }
        } catch {
          /* ignore malformed messages */
        }
      };
    },
    [patchRemote, state],
  );

  /**
   * Mesh calls send one copy of the video to every person, so each copy gets a share of the uplink.
   * Poor links get a smaller, lower-resolution picture instead of freezing.
   */
  const tuneSender = useCallback((conn: Conn) => {
    const peers = Math.max(1, conns.current.size);
    const base = peers <= 1 ? 1_500_000 : peers <= 3 ? 900_000 : 450_000;
    const cap = conn.quality === "poor" ? Math.min(base, 250_000) : conn.quality === "fair" ? Math.min(base, 600_000) : base;
    for (const t of conn.pc.getTransceivers()) {
      const sender = t.sender;
      if (sender.track?.kind !== "video") continue;
      try {
        const params = sender.getParameters();
        if (!params.encodings?.length) params.encodings = [{}];
        const enc = params.encodings[0];
        if (enc.maxBitrate === cap) continue;
        enc.maxBitrate = cap;
        enc.scaleResolutionDownBy = conn.quality === "poor" ? 2 : 1;
        void sender.setParameters(params).catch(() => undefined);
      } catch {
        /* some browsers do not allow changing encodings yet */
      }
    }
  }, []);

  /** Reads packet loss and round-trip time every few seconds and turns them into good, fair or poor. */
  const measure = useCallback(
    async (peerId: string, conn: Conn) => {
      if (conn.pc.connectionState !== "connected") return;
      try {
        const report = await conn.pc.getStats();
        let lost = 0;
        let received = 0;
        let rtt = 0;
        report.forEach((stat) => {
          if (stat.type === "inbound-rtp") {
            lost += Number(stat.packetsLost ?? 0);
            received += Number(stat.packetsReceived ?? 0);
          }
          if (stat.type === "candidate-pair" && stat.state === "succeeded" && (stat.nominated || stat.selected) && typeof stat.currentRoundTripTime === "number") {
            rtt = stat.currentRoundTripTime * 1000;
          }
        });
        const prev = conn.lastStats;
        conn.lastStats = { at: Date.now(), lost, received };
        if (!prev) return;
        const dLost = Math.max(0, lost - prev.lost);
        const dRecv = Math.max(0, received - prev.received);
        const loss = dLost + dRecv > 0 ? dLost / (dLost + dRecv) : 0;
        const next: Quality = loss > 0.08 || rtt > 600 ? "poor" : loss > 0.03 || rtt > 300 ? "fair" : "good";
        const rank: Record<Quality, number> = { unknown: 3, good: 3, fair: 2, poor: 1 };
        if (next === conn.quality) {
          conn.better = 0;
        } else if (rank[next] < rank[conn.quality]) {
          // Drop quality straight away; climb back only after two good readings in a row.
          conn.better = 0;
          conn.quality = next;
          patchRemote(peerId, { quality: next });
          tuneSender(conn);
        } else if (++conn.better >= 2) {
          conn.better = 0;
          conn.quality = next;
          patchRemote(peerId, { quality: next });
          tuneSender(conn);
        }
      } catch {
        /* stats are best effort */
      }
    },
    [patchRemote, tuneSender],
  );

  /** The side that made the offer asks for a fresh network route. The other side answers on the same connection. */
  const restartIce = useCallback(
    async (peerId: string, conn: Conn) => {
      if (conn.dead || conn.pc.signalingState === "closed") return;
      if (conn.pc.connectionState === "connected") return;
      if (!conn.initiator) return;
      if (conn.restarts >= 3) {
        conn.dead = true;
        return;
      }
      conn.restarts += 1;
      try {
        const offer = await conn.pc.createOffer({ iceRestart: true });
        await conn.pc.setLocalDescription(offer);
        await signal(peerId, "offer", conn.sid, conn.pc.localDescription);
        conn.restartTimer = setTimeout(() => void restartIce(peerId, conn), 6000);
      } catch {
        conn.dead = true;
      }
    },
    [signal],
  );

  const makeConn = useCallback(
    (peerId: string, sid: string, initiator: boolean): Conn => {
      const pc = new RTCPeerConnection({ iceServers: iceRef.current });
      const conn: Conn = { pc, sid, queue: [], remoteSet: false, dead: false, initiator, startedAt: Date.now(), restarts: 0, quality: "unknown", better: 0 };
      pc.onicecandidate = (e) => {
        if (e.candidate) void signal(peerId, "ice", sid, e.candidate.toJSON()).catch(() => undefined);
      };
      pc.ontrack = (e) => {
        const cur = info.current.get(peerId);
        const stream = cur?.stream ?? new MediaStream();
        if (!stream.getTracks().includes(e.track)) stream.addTrack(e.track);
        patchRemote(peerId, { stream });
        e.track.onunmute = () => publish();
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          clearTimeout(conn.restartTimer);
          conn.restarts = 0;
          patchRemote(peerId, { connected: true });
          tuneSender(conn);
        }
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          clearTimeout(conn.restartTimer);
          conn.dead = true;
          patchRemote(peerId, { connected: false });
        }
        if (pc.connectionState === "disconnected") {
          patchRemote(peerId, { connected: false });
          // Wi-Fi to mobile data hand-offs usually recover on their own; if not, the caller renegotiates the route.
          clearTimeout(conn.restartTimer);
          conn.restartTimer = setTimeout(() => void restartIce(peerId, conn), 3000);
        }
      };
      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === "failed" && !conn.dead) void restartIce(peerId, conn);
      };
      pc.ondatachannel = (e) => wireDc(peerId, e.channel);
      conns.current.set(peerId, conn);
      return conn;
    },
    [patchRemote, publish, restartIce, signal, tuneSender, wireDc],
  );

  const startOffer = useCallback(
    async (peerId: string) => {
      const sid = crypto.randomUUID();
      const old = conns.current.get(peerId);
      if (old) clearTimeout(old.restartTimer);
      old?.pc.close();
      const conn = makeConn(peerId, sid, true);
      conn.pc.addTransceiver("audio", { direction: "sendrecv" });
      conn.pc.addTransceiver("video", { direction: "sendrecv" });
      wireDc(peerId, conn.pc.createDataChannel("meet"));
      attachLocal(conn);
      const offer = await conn.pc.createOffer();
      await conn.pc.setLocalDescription(offer);
      await signal(peerId, "offer", sid, conn.pc.localDescription);
    },
    [attachLocal, makeConn, signal, wireDc],
  );

  const handleSignal = useCallback(
    async (s: { from: string; kind: string; payload: string }) => {
      let parsed: { sid: string; data: any };
      try {
        parsed = JSON.parse(s.payload);
      } catch {
        return;
      }
      const peerId = s.from;
      if (s.kind === "offer") {
        const old = conns.current.get(peerId);
        if (old && old.sid === parsed.sid && old.pc.signalingState !== "closed") {
          // The caller is restarting the route on the same connection.
          await old.pc.setRemoteDescription(parsed.data);
          old.remoteSet = true;
          for (const c of old.queue.splice(0)) await old.pc.addIceCandidate(c).catch(() => undefined);
          const reply = await old.pc.createAnswer();
          await old.pc.setLocalDescription(reply);
          await signal(peerId, "answer", parsed.sid, old.pc.localDescription);
          return;
        }
        if (old) clearTimeout(old.restartTimer);
        if (old && old.sid !== parsed.sid) old.pc.close();
        const conn = makeConn(peerId, parsed.sid, false);
        await conn.pc.setRemoteDescription(parsed.data);
        conn.remoteSet = true;
        attachLocal(conn);
        for (const c of conn.queue.splice(0)) await conn.pc.addIceCandidate(c).catch(() => undefined);
        const answer = await conn.pc.createAnswer();
        await conn.pc.setLocalDescription(answer);
        await signal(peerId, "answer", parsed.sid, conn.pc.localDescription);
        return;
      }
      const conn = conns.current.get(peerId);
      if (!conn || conn.sid !== parsed.sid) return;
      if (s.kind === "answer") {
        await conn.pc.setRemoteDescription(parsed.data);
        conn.remoteSet = true;
        for (const c of conn.queue.splice(0)) await conn.pc.addIceCandidate(c).catch(() => undefined);
      } else if (s.kind === "ice") {
        if (conn.remoteSet) await conn.pc.addIceCandidate(parsed.data).catch(() => undefined);
        else conn.queue.push(parsed.data);
      } else if (s.kind === "bye") {
        conn.pc.close();
        conn.dead = true;
      }
    },
    [attachLocal, makeConn, signal],
  );

  useEffect(() => {
    if (!active) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    let errors = 0;
    // Relay (TURN) details must be ready before the first connection, or calls behind strict networks fail to start.
    iceReady.current = Promise.race([
      nearbyIce()
        .then((res) => {
          if (res.iceServers?.length) iceRef.current = res.iceServers as RTCIceServer[];
        })
        .catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, 4000)),
    ]);
    const statsTimer = setInterval(() => {
      for (const [peerId, conn] of conns.current) void measure(peerId, conn);
    }, 3000);
    const onOnline = () => {
      clearTimeout(timer);
      void tick();
    };
    window.addEventListener("online", onOnline);

    const tick = async () => {
      try {
        await iceReady.current;
        if (stop) return;
        const res = await meetPoll({ data: { id: code, after: after.current } });
        if (stop) return;
        errors = 0;
        if (res.ended) {
          setStatus("ended");
          return;
        }
        setStatus("live");
        setTitle(res.title ?? "");
        setHostId(res.hostId ?? "");
        const here = new Set(res.peers.map((p) => p.userId));
        for (const p of res.peers) {
          missing.current.delete(p.userId);
          if (!info.current.has(p.userId)) {
            info.current.set(p.userId, { userId: p.userId, name: p.name, stream: null, state: { ...OFF }, connected: false, quality: "unknown" });
            if (firstPoll.current === false) playSound("join");
            knownPeers.current.add(p.userId);
            publish();
          }
        }
        for (const s of res.signals) {
          after.current = Math.max(after.current, s.id);
          await handleSignal(s).catch(() => undefined);
        }
        // Start or repair connections: the smaller id offers.
        for (const p of res.peers) {
          const conn = conns.current.get(p.userId);
          const stale = conn && !conn.pc.connectionState.match(/connected/) && Date.now() - conn.startedAt > 20_000;
          if ((!conn || conn.dead || stale) && meId < p.userId) await startOffer(p.userId).catch(() => undefined);
        }
        // Drop people who left.
        firstPoll.current = false;
        for (const id of [...info.current.keys()]) {
          if (here.has(id)) continue;
          const n = (missing.current.get(id) ?? 0) + 1;
          missing.current.set(id, n);
          if (n >= 3) {
            conns.current.get(id)?.pc.close();
            conns.current.delete(id);
            info.current.delete(id);
            missing.current.delete(id);
            playSound("leave");
            publish();
          }
        }
      } catch (err) {
        if (stop) return;
        const message = err instanceof Error ? err.message : "";
        if (/full/i.test(message)) {
          setStatus("full");
          return;
        }
        errors += 1;
        setStatus("reconnecting");
        // Keep trying for a few minutes: a lift ride through a dead zone should not end the call.
        if (errors > 150) {
          setStatus("ended");
          return;
        }
      }
      if (!stop) timer = setTimeout(tick, errors > 0 ? Math.min(4000, 1000 + errors * 250) : document.hidden ? 2500 : 1000);
    };
    void tick();
    const connsRef = conns.current;
    const infoRef = info.current;
    return () => {
      stop = true;
      clearTimeout(timer);
      clearInterval(statsTimer);
      window.removeEventListener("online", onOnline);
      for (const conn of connsRef.values()) {
        clearTimeout(conn.restartTimer);
        conn.pc.close();
      }
      connsRef.clear();
      infoRef.clear();
      void meetLeave({ data: { id: code } }).catch(() => undefined);
    };
  }, [active, code, handleSignal, measure, meId, publish, startOffer]);

  return { remotes, title, hostId, status, chat, sendChat, broadcastState, refreshOutgoing };
}
