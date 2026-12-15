import { native } from "@/lib/native-bridge";
import { UserAvatar } from "@/components/user-avatar";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  Copy,
  Hand,
  Link2,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Phone,
  PhoneOff,
  Send,
  Users,
  Video,
  VideoOff,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, Empty, Input, Page } from "@/components/ui";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useMeeting, type LocalMedia, type PeerState, type Quality, type Remote } from "@/lib/meet/engine";
import { playSound } from "@/lib/sound";
import { errText } from "@/lib/workspace/format";
import { boot, createMeeting, listMembers, meetingInfo, recentMeetings } from "@/server/fns";

const link = (code: string) => `${window.location.origin}/meet/${code}`;

/* ------------------------------------------------------------------ home */

export function MeetHome() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const recent = useQuery({ queryKey: ["meetings"], queryFn: () => recentMeetings(), refetchInterval: 10000 });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers() });
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const [title, setTitle] = useState("");
  const [join, setJoin] = useState("");
  const [ring, setRing] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const meId = session.data?.member?.userId;
  const online = new Set((session.data?.online ?? []).map((p) => p.userId));
  const people = (members.data ?? []).filter((m) => m.status === "active" && m.userId !== meId);

  async function start(audioOnly = false) {
    setBusy(true);
    try {
      const m = await createMeeting({ data: { title, invite: ring } });
      void client.invalidateQueries({ queryKey: ["meetings"] });
      await navigate({ to: "/meet/$code", params: { code: m.id }, search: { audio: audioOnly ? "1" : undefined } });
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  }

  function goJoin(e: React.FormEvent) {
    e.preventDefault();
    const raw = join.trim();
    const code = (raw.match(/meet\/([a-z0-9-]+)/i)?.[1] ?? raw).toLowerCase();
    if (code) void navigate({ to: "/meet/$code", params: { code }, search: { audio: undefined } });
  }

  return (
    <Page title="Meetings" lede="Video calls and screen sharing for your team. Audio and video go straight between participants.">
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-4 glass rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Video className="size-4" /> New meeting</h2>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meeting title (optional)" maxLength={80} />
          <div>
            <p className="mb-2 text-xs font-medium text-muted">Ring teammates (optional)</p>
            <div className="flex flex-wrap gap-2">
              {people.length === 0 ? <span className="text-xs text-muted">No other teammates yet.</span> : null}
              {people.map((p) => {
                const on = ring.includes(p.userId);
                return (
                  <button
                    key={p.userId}
                    type="button"
                    onClick={() => setRing((r) => (on ? r.filter((x) => x !== p.userId) : [...r, p.userId]))}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-accent bg-accent-soft text-accent" : "border-line hover:bg-surface-2"}`}
                  >
                    <UserAvatar userId={p.userId} name={p.name} size={26} online={online.has(p.userId)} />
                    {p.name}
                    {on ? <Check className="size-3.5" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => void start(false)}><Video className="size-4" /> Start video meeting</Button>
            <Button variant="outline" disabled={busy} onClick={() => void start(true)}><Phone className="size-4" /> Start voice call</Button>
          </div>
          <form className="flex gap-2 border-t border-line pt-4" onSubmit={goJoin}>
            <Input value={join} onChange={(e) => setJoin(e.target.value)} placeholder="Paste a meeting link or code (abc-defg-hij)" />
            <Button type="submit" variant="outline"><Link2 className="size-4" /> Join</Button>
          </form>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-semibold">Recent meetings</h2>
          {(recent.data ?? []).length === 0 ? <Empty title="Nothing yet" body="Meetings you start or are invited to show up here for three days." /> : null}
          <ul className="space-y-2">
            {(recent.data ?? []).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.title}</p>
                  <p className="text-xs text-muted">{m.ended ? "Ended" : m.live ? `${m.live} in the call` : "Open"} · {m.id}</p>
                </div>
                {!m.ended ? <Button variant="outline" className="h-8" onClick={() => void navigate({ to: "/meet/$code", params: { code: m.id }, search: { audio: undefined } })}>Join</Button> : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ room */

const tileAvatarSize = () => (typeof window !== "undefined" && window.innerWidth >= 640 ? 96 : 80);

type TileModel = { id: string; name: string; stream: MediaStream | null; mic: boolean; cam: boolean; screen: boolean; hand: boolean; local: boolean; connected: boolean; quality: Quality };

function useSpeaking(stream: MediaStream | null, enabled: boolean) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!stream || !enabled || stream.getAudioTracks().length === 0) {
      setSpeaking(false);
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return;
    }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
      setSpeaking(peak > 12);
    }, 250);
    return () => {
      clearInterval(timer);
      source.disconnect();
      void ctx.close().catch(() => undefined);
    };
  }, [stream, enabled]);
  return speaking;
}

function Tile({ tile, big, onPin, pinned }: { tile: TileModel; big?: boolean; onPin: () => void; pinned: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const speaking = useSpeaking(tile.stream, tile.mic && !tile.local);
  useEffect(() => {
    const el = ref.current;
    if (el && el.srcObject !== tile.stream) el.srcObject = tile.stream;
  }, [tile.stream]);
  const showVideo = Boolean(tile.stream) && (tile.cam || tile.screen);
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl bg-neutral-900 ${speaking ? "ring-2 ring-emerald-400" : "ring-1 ring-white/10"} ${big ? "h-full" : "aspect-video"}`}
      onDoubleClick={onPin}
    >
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={tile.local}
        className={`absolute inset-0 size-full ${tile.screen ? "object-contain bg-black" : "object-cover"} ${tile.local && !tile.screen ? "-scale-x-100" : ""} ${showVideo ? "" : "invisible"}`}
      />
      {!showVideo ? (
        <div className="absolute inset-0 grid place-items-center">
          <div className="rounded-full" style={{ boxShadow: speaking ? "0 0 0 6px color-mix(in srgb, var(--color-accent) 40%, transparent)" : undefined }}>
            <UserAvatar userId={tile.id} name={tile.name} size={tileAvatarSize()} />
          </div>
        </div>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-2.5 text-xs text-white">
        <span className="flex min-w-0 items-center gap-1.5">
          {!tile.mic ? <MicOff className="size-3.5 shrink-0 text-red-400" /> : null}
          <span className="truncate font-medium">{tile.local ? "You" : tile.name}{tile.screen ? " · presenting" : ""}</span>
          {!tile.connected && !tile.local ? <span className="rounded bg-amber-500/80 px-1.5 text-[10px]">connecting</span> : null}
          {tile.connected && !tile.local && tile.quality === "poor" ? <span className="rounded bg-red-500/80 px-1.5 text-[10px]" title="Packets are being lost. Video quality is lowered to keep the audio clear.">weak connection</span> : null}
          {tile.connected && !tile.local && tile.quality === "fair" ? <span className="rounded bg-amber-500/80 px-1.5 text-[10px]">unstable</span> : null}
        </span>
        {tile.hand ? <Hand className="size-4 shrink-0 text-amber-300" /> : null}
      </div>
      <button
        className="absolute top-2 right-2 rounded-full bg-black/50 p-1.5 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100"
        aria-label={pinned ? "Unpin" : "Spotlight"}
        onClick={onPin}
      >
        {pinned ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
      </button>
    </div>
  );
}

function CtrlButton({ on = true, danger, label, onClick, children, badge }: { on?: boolean; danger?: boolean; label: string; onClick: () => void; children: React.ReactNode; badge?: number }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`relative grid size-12 place-items-center rounded-full text-white transition active:scale-95 ${danger ? "bg-red-600 hover:bg-red-500" : on ? "bg-white/15 hover:bg-white/25" : "bg-white text-neutral-900 hover:bg-white/90"}`}
    >
      {children}
      {badge ? <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{badge}</span> : null}
    </button>
  );
}

export function MeetRoom({ code, audioOnly }: { code: string; audioOnly?: boolean }) {
  const navigate = useNavigate();
  const { user } = useCurrentUserState();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const info = useQuery({ queryKey: ["meeting", code], queryFn: () => meetingInfo({ data: { id: code } }), retry: false });
  const me = session.data?.member;
  const [joined, setJoined] = useState(false);
  const media = useRef<LocalMedia>({});
  const stateRef = useRef<PeerState>({ mic: true, cam: !audioOnly, screen: false, hand: false });
  const [ui, setUi] = useState<PeerState>(stateRef.current);
  // Lets the Android app keep the call alive in the background while a meeting is open.
  useEffect(() => {
    if (!joined) return;
    native.setMeetingActive(true, ui.screen);
  }, [joined, ui.screen]);
  useEffect(() => {
    if (!joined) return;
    return () => native.setMeetingActive(false);
  }, [joined]);
  const [preview, setPreview] = useState<MediaStream | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [panel, setPanel] = useState<"chat" | "people" | null>(null);
  const [unread, setUnread] = useState(0);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const chatEnd = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const canShare = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getDisplayMedia);

  const meId = me?.userId ?? user?.id ?? "";
  const engine = useMeeting({ code, meId, active: joined && Boolean(meId), media, state: stateRef });

  const setState = useCallback(
    (patch: Partial<PeerState>) => {
      stateRef.current = { ...stateRef.current, ...patch };
      setUi(stateRef.current);
      engine.broadcastState();
    },
    [engine],
  );

  const refreshRef = useRef(engine.refreshOutgoing);
  refreshRef.current = engine.refreshOutgoing;
  const recovering = useRef(false);

  /** If a headset is unplugged or the camera is taken by another app, get the device back instead of leaving a silent call. */
  const watchTrack = useCallback((track: MediaStreamTrack | undefined, kind: "audio" | "video") => {
    if (!track) return;
    track.addEventListener("ended", async () => {
      const current = kind === "audio" ? media.current.audio : media.current.camera;
      if (current !== track || recovering.current) return;
      recovering.current = true;
      const wasOn = kind === "audio" ? stateRef.current.mic : stateRef.current.cam;
      toast.message(kind === "audio" ? "Your microphone was disconnected. Trying to reconnect it…" : "Your camera was disconnected. Trying to reconnect it…");
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const fresh = await navigator.mediaDevices.getUserMedia(kind === "audio" ? { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } } : { video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
          const next = kind === "audio" ? fresh.getAudioTracks()[0] : fresh.getVideoTracks()[0];
          if (!next) break;
          next.enabled = wasOn;
          if (kind === "audio") media.current.audio = next;
          else media.current.camera = next;
          watchTrack(next, kind);
          refreshRef.current();
          if (kind === "video") setPreview(new MediaStream([next]));
          toast.success(kind === "audio" ? "Microphone is back." : "Camera is back.");
          recovering.current = false;
          return;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }
      recovering.current = false;
      if (kind === "audio") setState({ mic: false });
      else setState({ cam: false });
      toast.error(kind === "audio" ? "Could not get the microphone back. Plug it in again and tap the mic button." : "Could not get the camera back.");
    });
    // setState is stable enough for this one-shot handler
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Camera + microphone: ask once, in the lobby, so the join button is instant.
  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    (async () => {
      const md = navigator.mediaDevices;
      if (!md?.getUserMedia) {
        setMediaError("This browser cannot use the camera or microphone. Open the page over HTTPS in Chrome, Edge, Safari or Firefox.");
        return;
      }
      const tries: MediaStreamConstraints[] = audioOnly
        ? [{ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }, { audio: true, video: true }]
        : [{ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 }, facingMode: "user" } }, { audio: true }, { video: true }];
      for (const c of tries) {
        try {
          stream = await md.getUserMedia(c);
          break;
        } catch (e) {
          if (c === tries[tries.length - 1]) setMediaError(e instanceof Error && e.name === "NotAllowedError" ? "Camera and microphone are blocked. Allow them in the browser address bar, then reload." : "No camera or microphone was found. You can still join and listen.");
        }
      }
      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }
      if (stream) {
        media.current.audio = stream.getAudioTracks()[0];
        media.current.camera = stream.getVideoTracks()[0];
        watchTrack(media.current.audio, "audio");
        watchTrack(media.current.camera, "video");
        if (audioOnly && media.current.camera) media.current.camera.enabled = false;
        stateRef.current = { ...stateRef.current, mic: Boolean(media.current.audio), cam: Boolean(media.current.camera) && !audioOnly };
        setUi(stateRef.current);
        setPreview(stream);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [audioOnly, watchTrack]);

  // Always release the devices when leaving the page.
  useEffect(
    () => () => {
      media.current.audio?.stop();
      media.current.camera?.stop();
      media.current.screen?.stop();
    },
    [],
  );

  useEffect(() => {
    if (!joined) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    let lock: { release: () => Promise<void> } | null = null;
    const hold = () => { void nav.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => undefined); };
    hold();
    // The browser drops the screen lock when the tab is hidden, so take it again when the person comes back.
    const onVisible = () => { if (document.visibilityState === "visible") hold(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("beforeunload", warn);
      clearInterval(timer);
      void lock?.release().catch(() => undefined);
    };
  }, [joined]);

  useEffect(() => {
    if (panel === "chat") setUnread(0);
    else if (engine.chat.length) setUnread((n) => (engine.chat[engine.chat.length - 1]?.mine ? n : n + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine.chat.length]);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: "end" });
  }, [engine.chat.length, panel]);
  useEffect(() => {
    const on = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  function toggleMic() {
    const track = media.current.audio;
    if (!track) return toast.error("No microphone available.");
    track.enabled = !stateRef.current.mic;
    setState({ mic: track.enabled });
  }
  function toggleCam() {
    const track = media.current.camera;
    if (!track) return toast.error("No camera available.");
    track.enabled = !stateRef.current.cam;
    setState({ cam: track.enabled });
  }

  async function toggleScreen() {
    if (media.current.screen) return stopScreen();
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      const track = display.getVideoTracks()[0];
      if (!track) return;
      track.onended = () => stopScreen();
      media.current.screen = track;
      setScreenStream(display);
      engine.refreshOutgoing();
      setState({ screen: true });
      playSound("sent");
    } catch (e) {
      if (!(e instanceof Error && e.name === "NotAllowedError")) toast.error(errText(e));
    }
  }
  function stopScreen() {
    media.current.screen?.stop();
    media.current.screen = undefined;
    setScreenStream(null);
    engine.refreshOutgoing();
    setState({ screen: false });
  }

  function leave() {
    stopScreen();
    setJoined(false);
    void navigate({ to: "/meet" });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link(code));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.message(link(code));
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.().catch(() => undefined);
  }

  const localStream = useMemo(() => {
    const tracks: MediaStreamTrack[] = [];
    const video = media.current.screen ?? media.current.camera;
    if (video) tracks.push(video);
    return tracks.length ? new MediaStream(tracks) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined, screenStream, preview]);

  const tiles: TileModel[] = [
    { id: meId || "me", name: me?.name ?? "You", stream: localStream, mic: ui.mic, cam: ui.cam, screen: ui.screen, hand: ui.hand, local: true, connected: true, quality: "good" as Quality },
    ...engine.remotes.map((r: Remote) => ({ id: r.userId, name: r.name, stream: r.stream, mic: r.state.mic, cam: r.state.cam, screen: r.state.screen, hand: r.state.hand, local: false, connected: r.connected, quality: r.quality })),
  ];
  const presenter = tiles.find((t) => t.screen && !t.local) ?? tiles.find((t) => t.screen);
  const spotlightId = pinned && tiles.some((t) => t.id === pinned) ? pinned : presenter?.id ?? null;
  const spotlight = tiles.find((t) => t.id === spotlightId) ?? null;
  const others = tiles.filter((t) => t.id !== spotlightId);
  const cols = tiles.length <= 1 ? "grid-cols-1" : tiles.length === 2 ? "grid-cols-1 sm:grid-cols-2" : tiles.length <= 4 ? "grid-cols-2" : tiles.length <= 6 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  /* ---------- guards ---------- */
  if (info.isPending || session.isPending) return <div className="fixed inset-0 z-50 grid place-items-center bg-neutral-950 text-white">Loading meeting…</div>;
  if (!info.data?.found) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-neutral-950 p-6 text-center text-white">
        <div>
          <p className="text-lg font-semibold">This meeting has ended or does not exist</p>
          <p className="mt-1 text-sm text-white/60">Code: {code}</p>
          <Button className="mt-5" onClick={() => void navigate({ to: "/meet" })}>Back to meetings</Button>
        </div>
      </div>
    );
  }
  if (engine.status === "ended" && joined) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-neutral-950 p-6 text-center text-white">
        <div>
          <p className="text-lg font-semibold">The meeting ended</p>
          <Button className="mt-5" onClick={() => void navigate({ to: "/meet" })}>Back to meetings</Button>
        </div>
      </div>
    );
  }
  if (engine.status === "full") {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-neutral-950 p-6 text-center text-white">
        <div>
          <p className="text-lg font-semibold">This meeting is full</p>
          <p className="mt-1 text-sm text-white/60">Up to 8 people can join one meeting.</p>
          <Button className="mt-5" onClick={() => void navigate({ to: "/meet" })}>Back to meetings</Button>
        </div>
      </div>
    );
  }

  /* ---------- lobby ---------- */
  if (!joined) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950 text-white">
        <div className="mx-auto grid min-h-full max-w-5xl items-center gap-8 p-6 md:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-neutral-900 ring-1 ring-white/10">
              <LobbyVideo stream={preview} show={ui.cam} />
              {!(preview && ui.cam) ? (
                <div className="absolute inset-0 grid place-items-center">
                  <UserAvatar userId={me?.userId} name={me?.name ?? "You"} size={96} />
                </div>
              ) : null}
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3">
                <CtrlButton on={ui.mic} label={ui.mic ? "Mute" : "Unmute"} onClick={toggleMic}>{ui.mic ? <Mic className="size-5" /> : <MicOff className="size-5" />}</CtrlButton>
                <CtrlButton on={ui.cam} label={ui.cam ? "Turn camera off" : "Turn camera on"} onClick={toggleCam}>{ui.cam ? <Video className="size-5" /> : <VideoOff className="size-5" />}</CtrlButton>
              </div>
            </div>
            {mediaError ? <p className="mt-3 rounded-lg bg-amber-500/15 px-3 py-2 text-sm text-amber-200">{mediaError}</p> : null}
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs tracking-wide text-white/50 uppercase">Ready to join?</p>
              <h1 className="mt-1 text-2xl font-semibold">{info.data.title}</h1>
              <p className="mt-2 text-sm text-white/60">
                {info.data.people.length === 0 ? "No one else is here yet." : `${info.data.people.map((p) => p.name).join(", ")} ${info.data.people.length === 1 ? "is" : "are"} in the meeting.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button className="h-11 px-6" onClick={() => { setJoined(true); playSound("join"); }}>Join now</Button>
              <Button variant="outline" className="h-11 border-white/20 bg-transparent text-white hover:bg-white/10" onClick={() => void navigate({ to: "/meet" })}>Cancel</Button>
            </div>
            <button className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white" onClick={() => void copy()}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Link copied" : "Copy invite link"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- in the call ---------- */
  return (
    <div ref={root} className="fixed inset-0 z-50 flex flex-col bg-neutral-950 text-white">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{engine.title || info.data.title}</p>
          <p className="text-xs text-white/50">{mm}:{ss} · {tiles.length} {tiles.length === 1 ? "person" : "people"} · {code}</p>
        </div>
        <div className="flex items-center gap-2">
          {engine.status === "reconnecting" ? <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs text-amber-200">Reconnecting…</span> : null}
          <button className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20" onClick={() => void copy()}>
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Invite link"}
          </button>
          <button className="hidden rounded-full bg-white/10 p-2 hover:bg-white/20 sm:block" aria-label="Fullscreen" onClick={toggleFullscreen}>{fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3">
        <main className="min-h-0 flex-1 overflow-y-auto">
          {spotlight ? (
            <div className="flex h-full flex-col gap-3 lg:flex-row">
              <div className="min-h-0 flex-1"><Tile big tile={spotlight} pinned={pinned === spotlight.id} onPin={() => setPinned(pinned === spotlight.id ? null : spotlight.id)} /></div>
              {others.length ? (
                <div className="flex gap-3 overflow-x-auto lg:w-56 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden">
                  {others.map((t) => <div key={t.id} className="w-44 shrink-0 lg:w-full"><Tile tile={t} pinned={false} onPin={() => setPinned(t.id)} /></div>)}
                </div>
              ) : null}
            </div>
          ) : (
            <div className={`grid h-full content-center gap-3 ${cols}`}>
              {tiles.map((t) => <Tile key={t.id} tile={t} pinned={false} onPin={() => setPinned(t.id)} />)}
            </div>
          )}
          {tiles.length === 1 ? <p className="mt-4 text-center text-sm text-white/50">Waiting for others. Share the invite link or ring teammates from Meetings.</p> : null}
        </main>

        {panel ? (
          <aside className="fixed inset-x-0 bottom-0 z-10 flex h-[70%] flex-col rounded-t-2xl bg-neutral-900 p-4 shadow-2xl md:static md:h-auto md:w-80 md:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">{panel === "chat" ? "In-call messages" : "People"}</h2>
              <button className="rounded-full p-1 hover:bg-white/10" aria-label="Close panel" onClick={() => setPanel(null)}><X className="size-4" /></button>
            </div>
            {panel === "people" ? (
              <ul className="space-y-2 overflow-y-auto text-sm">
                {tiles.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <UserAvatar userId={t.id} name={t.name} size={28} />
                      <span className="truncate">{t.local ? `${t.name} (you)` : t.name}</span>
                    </span>
                    <span className="flex items-center gap-2 text-white/60">
                      {t.hand ? <Hand className="size-4 text-amber-300" /> : null}
                      {t.screen ? <Monitor className="size-4 text-emerald-300" /> : null}
                      {t.mic ? <Mic className="size-4" /> : <MicOff className="size-4 text-red-400" />}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <div className="flex-1 space-y-2 overflow-y-auto pr-1 text-sm">
                  {engine.chat.length === 0 ? <p className="text-white/50">Messages here are only visible during the call.</p> : null}
                  {engine.chat.map((m) => (
                    <div key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.mine ? "ml-auto bg-accent text-white" : "bg-white/10"}`}>
                      {!m.mine ? <p className="text-[11px] font-semibold text-white/60">{m.name}</p> : null}
                      <p className="break-words whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                  <div ref={chatEnd} />
                </div>
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); engine.sendChat(draft, me?.name ?? "Guest"); setDraft(""); }}>
                  <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Send a message" className="h-10 min-w-0 flex-1 rounded-full bg-white/10 px-4 text-sm outline-none placeholder:text-white/40" />
                  <button className="grid size-10 place-items-center rounded-full bg-accent" aria-label="Send"><Send className="size-4" /></button>
                </form>
              </>
            )}
          </aside>
        ) : null}
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-3 px-4 pb-5">
        <CtrlButton on={ui.mic} label={ui.mic ? "Mute" : "Unmute"} onClick={toggleMic}>{ui.mic ? <Mic className="size-5" /> : <MicOff className="size-5" />}</CtrlButton>
        <CtrlButton on={ui.cam} label={ui.cam ? "Turn camera off" : "Turn camera on"} onClick={toggleCam}>{ui.cam ? <Video className="size-5" /> : <VideoOff className="size-5" />}</CtrlButton>
        {canShare ? <CtrlButton on={!ui.screen} label={ui.screen ? "Stop presenting" : "Share screen"} onClick={() => void toggleScreen()}>{ui.screen ? <MonitorOff className="size-5" /> : <Monitor className="size-5" />}</CtrlButton> : null}
        <CtrlButton on={!ui.hand} label={ui.hand ? "Lower hand" : "Raise hand"} onClick={() => setState({ hand: !stateRef.current.hand })}><Hand className="size-5" /></CtrlButton>
        <CtrlButton on={panel !== "chat"} label="Messages" badge={unread} onClick={() => { setPanel(panel === "chat" ? null : "chat"); setUnread(0); }}><MessageSquare className="size-5" /></CtrlButton>
        <CtrlButton on={panel !== "people"} label="People" onClick={() => setPanel(panel === "people" ? null : "people")}><Users className="size-5" /></CtrlButton>
        <CtrlButton danger label="Leave" onClick={leave}><PhoneOff className="size-5" /></CtrlButton>
      </footer>
    </div>
  );
}

function LobbyVideo({ stream, show }: { stream: MediaStream | null; show: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  return <video ref={ref} autoPlay playsInline muted className={`absolute inset-0 size-full -scale-x-100 object-cover ${show && stream ? "" : "invisible"}`} />;
}
