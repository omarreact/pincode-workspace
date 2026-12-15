import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  CornerUpLeft,
  FileText,
  Image as ImageIcon,
  Mic,
  MessageSquarePlus,
  Paperclip,
  Pencil,
  Phone,
  Pin,
  Search,
  SendHorizontal,
  Smile,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, Input, Modal } from "@/components/ui";
import { UploadTray } from "@/components/upload-tray";
import { useUploadQueue } from "@/lib/workspace/use-upload-queue";
import { UserAvatar } from "@/components/user-avatar";
import { errText } from "@/lib/workspace/format";
import { scopeOf } from "@/lib/workspace/permissions";
import { fileDownloadUrl } from "@/lib/workspace/transfer";
import type { Channel, ChatMessage } from "@/lib/workspace/types";
import { boot, createChannel, createDm, createMeeting, deleteChannel, deleteMessage, editMessage, listMembers, loadChannels, openChannel, pinMessage, pulseTyping, reactMessage, sendMessage, syncChannel } from "@/server/fns";

const QUICK = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const EMOJI = "😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😉 😊 😍 🥰 😘 😎 🤩 🥳 😇 🤔 😐 😴 😢 😭 😡 🤯 😱 🙄 😬 🤗 🫡 👍 👎 👏 🙌 🙏 💪 👌 ✌️ 🤝 👀 🔥 ✨ 🎉 ❤️ 💙 💯 ✅ ❌ ⚠️ 🚀 💡 📌 📎 📅 ⏰ ☕ 🍕".split(" ");

/** Direct chats show the other person's picture; groups show a group icon. */
function ChatAvatar({ userId, name, size = 44, online }: { userId?: string; name: string; size?: number; online?: boolean }) {
  if (userId) return <UserAvatar userId={userId} name={name} size={size} online={online} />;
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink" style={{ width: size, height: size }} title={name}>
      <Users style={{ width: size * 0.5, height: size * 0.5 }} aria-hidden />
    </span>
  );
}

function clock(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function listStamp(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return clock(iso);
  if (diff === 1) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: "short" });
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit", year: "2-digit" });
}
function dayLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}
const isAudio = (name?: string | null) => Boolean(name && (/\.(mp3|wav|m4a|aac|ogg|oga|opus|flac)$/i.test(name) || /^voice-note.*\.webm$/i.test(name)));
const isVideo = (name?: string | null) => Boolean(name && !isAudio(name) && /\.(mp4|webm|mov|m4v)$/i.test(name));
const isImage = (name?: string | null) => Boolean(name && /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(name));

/* ----------------------------------------------------------------- shell */

export function ChatIndex({ scope }: { scope?: string }) {
  return <ChatShell scope={scope} />;
}
export function ChatRoom({ id }: { id: string }) {
  return <ChatShell id={id} />;
}

function ChatShell({ scope, id }: { scope?: string; id?: string }) {
  return (
    <div className="flex h-[calc(100dvh-5rem)] overflow-hidden bg-surface md:h-[calc(100dvh-5.75rem)]">
      <ChatList scope={scope} activeId={id} className={id ? "hidden lg:flex" : "flex"} />
      <section className={`min-w-0 flex-1 ${id ? "flex" : "hidden lg:flex"}`}>
        {id ? <Conversation key={id} id={id} /> : <ChatPlaceholder />}
      </section>
    </div>
  );
}

function ChatPlaceholder() {
  return (
    <div className="grid w-full place-items-center bg-surface-2 p-8 text-center">
      <div className="max-w-sm">
        <div className="mx-auto grid size-24 place-items-center rounded-full bg-accent-soft text-accent"><Users className="size-10" /></div>
        <h2 className="mt-6 text-2xl font-light">PINCODE IT Team Chat</h2>
        <p className="mt-2 text-sm text-muted">Pick a conversation on the left, or start a new chat. Messages, files and calls stay inside your workspace.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ list */

function ChatList({ scope, activeId, className }: { scope?: string; activeId?: string; className: string }) {
  const channels = useQuery({ queryKey: ["channels", scope ?? "all"], queryFn: () => loadChannels({ data: { scope: scope === "announcements" ? "channel" : scope } }), refetchInterval: 8000 });
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "groups" | "dm">("all");
  const [open, setOpen] = useState(false);
  const online = useMemo(() => new Set((session.data?.online ?? []).map((p) => p.userId)), [session.data?.online]);
  const meId = session.data?.member?.userId;

  const rows = useMemo(() => {
    let list = (channels.data ?? []).filter((c) => scope !== "announcements" || c.name === "announcements");
    if (filter === "unread") list = list.filter((c) => c.unread > 0);
    if (filter === "groups") list = list.filter((c) => c.kind !== "dm");
    if (filter === "dm") list = list.filter((c) => c.kind === "dm");
    const needle = q.trim().toLowerCase();
    if (needle) list = list.filter((c) => `${c.display} ${c.description} ${c.lastBody ?? ""}`.toLowerCase().includes(needle));
    return [...list].sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? "") || a.display.localeCompare(b.display));
  }, [channels.data, filter, q, scope]);

  const FILTERS = [["all", "All"], ["unread", "Unread"], ["groups", "Groups"], ["dm", "Direct"]] as const;

  return (
    <aside className={`w-full shrink-0 flex-col border-r border-line lg:w-[330px] xl:w-[360px] ${className}`}>
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h1 className="text-xl font-semibold">Chats</h1>
        <button className="grid size-9 place-items-center rounded-full hover:bg-surface-2" aria-label="New chat" onClick={() => setOpen(true)}><MessageSquarePlus className="size-5" /></button>
      </div>
      <div className="px-3 pb-2">
        <label className="flex h-10 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm text-muted">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search or start a new chat" className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted" />
        </label>
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {FILTERS.map(([key, label]) => (
            <button key={key} onClick={() => setFilter(key)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${filter === key ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted hover:text-ink"}`}>{label}</button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {channels.isPending ? <p className="p-6 text-center text-sm text-muted">Loading chats…</p> : null}
        {!channels.isPending && rows.length === 0 ? <p className="p-6 text-center text-sm text-muted">{q || filter !== "all" ? "No chats match." : "No conversations yet. Start one with the + button."}</p> : null}
        {rows.map((c: Channel) => {
          const dmOther = c.kind === "dm" ? c.memberIds.find((m) => m !== meId) : undefined;
          const active = c.id === activeId;
          return (
            <Link key={c.id} to="/chat/$id" params={{ id: c.id }} className={`flex items-center gap-3 px-3 py-3 ${active ? "bg-surface-2" : "hover:bg-surface-2/60"}`}>
              <ChatAvatar userId={dmOther} name={c.display} online={dmOther ? online.has(dmOther) : false} />
              <span className="min-w-0 flex-1 border-b border-line/60 pb-3 -mb-3">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{c.display}</span>
                  <span className={`shrink-0 text-xs ${c.unread ? "font-semibold text-accent-ink" : "text-muted"}`}>{listStamp(c.lastAt)}</span>
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm text-muted">
                    {c.lastBody ? <>{c.kind !== "dm" && c.lastAuthor ? <span>{c.lastAuthor.split(" ")[0]}: </span> : null}{c.lastBody}</> : c.description || (c.kind === "dm" ? "Say hello 👋" : "No messages yet")}
                  </span>
                  {c.unread ? <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-fg">{c.unread > 99 ? "99+" : c.unread}</span> : null}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <NewChatDialog open={open} onClose={() => setOpen(false)} />
    </aside>
  );
}

function NewChatDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers(), enabled: open });
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const [tab, setTab] = useState<"dm" | "channel">("dm");
  const [name, setName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [find, setFind] = useState("");
  const meId = session.data?.member?.userId;
  const people = (members.data ?? []).filter((m) => m.status === "active" && m.userId !== meId && m.name.toLowerCase().includes(find.trim().toLowerCase()));

  async function openDm(userId: string) {
    try {
      const res = (await createDm({ data: { userIds: [userId] } })) as unknown as { channel?: { id?: string } } | undefined;
      await client.invalidateQueries({ queryKey: ["channels"] });
      const channelId = res?.channel?.id;
      onClose();
      if (channelId) await navigate({ to: "/chat/$id", params: { id: channelId } });
    } catch (e) {
      toast.error(errText(e));
    }
  }
  async function makeChannel(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = (await createChannel({ data: { name, isPrivate } })) as unknown as { id?: string; channel?: { id?: string } } | undefined;
      setName("");
      await client.invalidateQueries({ queryKey: ["channels"] });
      onClose();
      const newId = res?.channel?.id ?? res?.id;
      if (newId) await navigate({ to: "/chat/$id", params: { id: newId } });
    } catch (err) {
      toast.error(errText(err));
    }
  }

  return (
    <Modal open={open} title="New chat" onClose={onClose}>
      <div className="mb-4 flex gap-2">
        {([["dm", "Direct message"], ["channel", "New channel"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === k ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted"}`}>{label}</button>
        ))}
      </div>
      {tab === "dm" ? (
        <div>
          <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search teammates" />
          <ul className="mt-3 max-h-72 overflow-y-auto">
            {people.map((m) => (
              <li key={m.userId}>
                <button className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-surface-2" onClick={() => void openDm(m.userId)}>
                  <UserAvatar userId={m.userId} name={m.name} size={38} />
                  <span><span className="block text-sm font-medium">{m.name}</span><span className="block text-xs text-muted">{m.jobTitle || m.department}</span></span>
                </button>
              </li>
            ))}
            {people.length === 0 ? <li className="p-4 text-center text-sm text-muted">No teammates found.</li> : null}
          </ul>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={makeChannel}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="channel-name" required />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} /> Private channel</label>
          <Button type="submit">Create channel</Button>
        </form>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------- conversation */

function Conversation({ id }: { id: string }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const room = useQuery({ queryKey: ["channel", id], queryFn: () => openChannel({ data: { id } }) });
  const [body, setBody] = useState("");
  const [reply, setReply] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [filter, setFilter] = useState("");
  const [searching, setSearching] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [link, setLink] = useState<"connecting" | "live" | "polling" | "offline">("connecting");
  const queue = useUploadQueue();
  const [attachOpen, setAttachOpen] = useState(false);
  const [recording, setRecording] = useState<{ startedAt: number } | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordedChunks = useRef<Blob[]>([]);
  const recordKeep = useRef(true);
  const photoInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const documentInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [calling, setCalling] = useState(false);
  const seen = useRef("");
  const fingerprint = useRef("");
  const mode = useRef(link);
  mode.current = link;
  const scroller = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const prevCount = useRef(0);
  const data = room.data;
  const me = session.data?.member?.userId;
  const channel = data?.channel;
  const people = data?.people ?? [];
  const isDm = channel?.kind === "dm";
  const other = isDm ? people.find((p) => p.userId !== me) : undefined;
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: ["channel", id] }), [client, id]);

  useEffect(() => {
    let stopped = false;
    let source: EventSource | null = null;
    let poll = 0;
    const apply = async (m: "live" | "polling") => {
      try {
        const sync = await syncChannel({ data: { id, after: seen.current || undefined } });
        if (stopped) return;
        seen.current = sync.serverTime;
        setLink(m);
        if (sync.fingerprint !== fingerprint.current) {
          fingerprint.current = sync.fingerprint;
          await client.invalidateQueries({ queryKey: ["channel", id] });
          void client.invalidateQueries({ queryKey: ["channels"] });
        }
      } catch {
        if (!stopped) setLink("offline");
      }
    };
    const startPoll = () => {
      if (poll) return;
      setLink("polling");
      void apply("polling");
      poll = window.setInterval(() => void apply("polling"), 2500);
    };
    try {
      source = new EventSource(`/api/chat/stream?channelId=${encodeURIComponent(id)}`);
      source.onopen = () => {
        if (!stopped) setLink("live");
      };
      source.onmessage = () => {
        if (!stopped) void apply("live");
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
    }, 4000);
    return () => {
      stopped = true;
      source?.close();
      window.clearInterval(poll);
      window.clearTimeout(giveUp);
    };
  }, [client, id]);

  const messages = useMemo(() => data?.messages ?? [], [data?.messages]);
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  // Stick to the bottom for new messages when the reader is already there (or wrote them).
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const last = messages[messages.length - 1];
    if (messages.length !== prevCount.current && (atBottom || last?.userId === me || prevCount.current === 0)) {
      el.scrollTo({ top: el.scrollHeight, behavior: prevCount.current === 0 ? "auto" : "smooth" });
    }
    prevCount.current = messages.length;
  }, [messages, atBottom, me]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [body]);

  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    const text = body.trim();
    if (!text) return;
    try {
      if (editing) {
        await editMessage({ data: { messageId: editing.id, body: text } });
        setEditing(null);
      } else {
        await sendMessage({ data: { channelId: id, body: text, replyToId: reply?.id || undefined } });
        setReply(null);
      }
      setBody("");
      setEmojiOpen(false);
      await refresh();
      void client.invalidateQueries({ queryKey: ["channels"] });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  /** Every file becomes its own message, so a batch of photos lands as separate bubbles, like a phone chat. */
  function queueFiles(files: File[]) {
    if (!files.length) return;
    const caption = files.length === 1 ? body.trim() : "";
    if (caption) setBody("");
    setAttachOpen(false);
    queue.add(files, { category: "chat-files" }, async (uploaded, file) => {
      await sendMessage({ data: { channelId: id, body: caption || file.name, fileId: uploaded.id } });
      await refresh();
      void client.invalidateQueries({ queryKey: ["channels"] });
    });
  }

  async function startRecording() {
    if (recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice notes are not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      recordedChunks.current = [];
      recordKeep.current = true;
      rec.ondataavailable = (event) => { if (event.data.size) recordedChunks.current.push(event.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(null);
        if (!recordKeep.current || !recordedChunks.current.length) return;
        const mime = rec.mimeType || "audio/webm";
        const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
        const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
        queueFiles([new File(recordedChunks.current, `voice-note-${stamp}.${ext}`, { type: mime.split(";")[0] })]);
      };
      recorder.current = rec;
      rec.start(500);
      setAttachOpen(false);
      setRecordSeconds(0);
      setRecording({ startedAt: Date.now() });
    } catch {
      toast.error("Allow microphone access to record a voice note.");
    }
  }

  function stopRecording(send: boolean) {
    recordKeep.current = send;
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    else setRecording(null);
  }

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - recording.startedAt) / 1000);
      setRecordSeconds(seconds);
      if (seconds >= 600) stopRecording(true);
    }, 500);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => () => {
    recordKeep.current = false;
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  }, []);

  async function startCall(audio: boolean) {
    setCalling(true);
    try {
      const m = await createMeeting({ data: { title: channel?.display.replace(/^#/, "") ? `${channel?.display} call` : "Call", channelId: id } });
      await navigate({ to: "/meet/$code", params: { code: m.id }, search: { audio: audio ? "1" : undefined } });
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setCalling(false);
    }
  }

  const react = (messageId: string, emoji: string) => void reactMessage({ data: { messageId, emoji } }).then(refresh).catch((e) => toast.error(errText(e)));

  const shown = messages.filter((m) => !filter.trim() || `${m.author} ${m.body} ${m.fileName ?? ""}`.toLowerCase().includes(filter.trim().toLowerCase()));
  const pinned = [...messages].reverse().find((m) => m.pinned && !m.deleted);
  const typing = data?.typing ?? [];

  if (room.isError) return <div className="grid w-full place-items-center p-8 text-center text-sm text-muted">{errText(room.error)}</div>;

  const subtitle = typing.length
    ? <span className="text-accent-ink">{typing.map((t) => t.name.split(" ")[0]).join(", ")} typing…</span>
    : link === "offline"
      ? "Reconnecting…"
      : isDm
        ? other?.online ? "online" : "offline"
        : `${people.length} members${people.filter((p) => p.online).length ? ` · ${people.filter((p) => p.online).length} online` : ""}`;

  return (
    <div
      className="relative flex min-w-0 flex-1 flex-col"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); queueFiles(Array.from(e.dataTransfer.files ?? [])); }}
    >
      <header className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2.5">
        <Link to="/chat" search={{ scope: undefined }} className="grid size-9 place-items-center rounded-full hover:bg-surface-2 lg:hidden" aria-label="Back to chats"><ArrowLeft className="size-5" /></Link>
        <ChatAvatar userId={other?.userId} name={channel?.display ?? "…"} size={40} online={Boolean(other?.online)} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{channel?.display ?? "Loading…"}</p>
          <p className="truncate text-xs text-muted">{subtitle}</p>
        </div>
        <button disabled={calling} className="grid size-10 place-items-center rounded-full hover:bg-surface-2" aria-label="Video call" title="Start video call" onClick={() => void startCall(false)}><Video className="size-5" /></button>
        <button disabled={calling} className="grid size-10 place-items-center rounded-full hover:bg-surface-2" aria-label="Voice call" title="Start voice call" onClick={() => void startCall(true)}><Phone className="size-5" /></button>
        <button className="grid size-10 place-items-center rounded-full hover:bg-surface-2" aria-label="Search in chat" onClick={() => { setSearching((s) => !s); setFilter(""); }}><Search className="size-5" /></button>
        {scopeOf(session.data?.member?.role ?? "viewer", "channel", "delete") !== "none" && channel?.name !== "general" && channel?.name !== "announcements" ? (
          <button
            className="grid size-10 place-items-center rounded-full text-danger hover:bg-surface-2"
            aria-label={isDm ? "Delete conversation" : "Delete channel"}
            title={isDm ? "Delete conversation" : "Delete channel"}
            onClick={async () => {
              if (!window.confirm(`${isDm ? "Delete this conversation" : "Delete this channel"} with all its messages? You can restore it from Deleted items for 30 days.`)) return;
              try {
                await deleteChannel({ data: { id } });
                toast.success("Deleted.");
                await client.invalidateQueries({ queryKey: ["channels"] });
                await navigate({ to: "/chat", search: { scope: undefined } });
              } catch (e) {
                toast.error(errText(e));
              }
            }}
          >
            <Trash2 className="size-5" />
          </button>
        ) : null}
      </header>

      {searching ? (
        <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
          <Search className="size-4 text-muted" />
          <input autoFocus value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search messages in this chat" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          <button aria-label="Close search" onClick={() => { setSearching(false); setFilter(""); }}><X className="size-4" /></button>
        </div>
      ) : null}
      {pinned ? (
        <button className="flex items-center gap-2 border-b border-line bg-surface px-4 py-1.5 text-left text-xs text-muted hover:bg-surface-2" onClick={() => document.getElementById(`m-${pinned.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })}>
          <Pin className="size-3.5 shrink-0 text-accent" /><span className="truncate"><b className="text-ink">{pinned.author}</b> · {pinned.body}</span>
        </button>
      ) : null}

      <div
        ref={scroller}
        className="pin-chat-wall min-h-0 flex-1 overflow-y-auto px-2.5 py-4 sm:px-4 md:px-[6%]"
        onScroll={(e) => { const el = e.currentTarget; setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80); }}
        onClick={() => { setMenu(null); setEmojiOpen(false); setAttachOpen(false); }}
      >
        {room.isPending ? <p className="py-10 text-center text-sm text-muted">Loading messages…</p> : null}
        {!room.isPending && shown.length === 0 ? (
          <p className="mx-auto mt-10 w-fit rounded-xl bg-surface/90 px-4 py-2 text-center text-sm text-muted shadow-sm ring-1 ring-line">{filter ? "No messages match." : "No messages yet. Say hello 👋"}</p>
        ) : null}
        {shown.map((m, i) => {
          const prev = shown[i - 1];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const grouped = !newDay && prev && prev.userId === m.userId && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60_000;
          const mine = m.userId === me;
          const quoted = m.replyToId ? byId.get(m.replyToId) : undefined;
          return (
            <div key={m.id}>
              {newDay ? <div className="my-3 flex justify-center"><span className="rounded-full bg-surface/90 px-3 py-1 text-xs text-muted shadow-sm ring-1 ring-line">{dayLabel(m.createdAt)}</span></div> : null}
              <div id={`m-${m.id}`} className={`group flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${grouped ? "mt-0.5" : "mt-2"}`}>
                {!mine && !isDm ? (grouped ? <span className="w-[30px] shrink-0" /> : <UserAvatar userId={m.userId} name={m.author} size={30} className="self-start" />) : null}
                <div className={`relative max-w-[85%] md:max-w-[70%] ${m.reactions.length ? "mb-4" : ""}`}>
                  <div className={`relative rounded-2xl px-3 py-1.5 text-[15px] shadow-sm ${mine ? "bg-accent text-accent-fg" : "bg-surface text-ink ring-1 ring-line"} ${!grouped ? (mine ? "rounded-tr-md" : "rounded-tl-md") : ""}`}>
                    {!mine && !isDm && !grouped ? <p className="text-[13px] font-semibold text-accent-ink">{m.author}</p> : null}
                    {quoted ? (
                      <button className={`mb-1 block w-full rounded-md border-l-4 border-accent px-2 py-1 text-left text-xs ${mine ? "bg-black/15" : "bg-accent-soft"}`} onClick={() => document.getElementById(`m-${quoted.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })}>
                        <span className="block font-semibold">{quoted.userId === me ? "You" : quoted.author}</span>
                        <span className="line-clamp-2 opacity-80">{quoted.deleted ? "Message removed" : quoted.body}</span>
                      </button>
                    ) : null}
                    {m.deleted ? (
                      <p className="italic opacity-60">🚫 This message was removed</p>
                    ) : (
                      <>
                        {m.fileId && m.fileName ? (
                          isAudio(m.fileName) ? (
                            <audio controls preload="none" src={fileDownloadUrl(m.fileId)} className="mb-1 h-10 w-64 max-w-full" aria-label={m.fileName} />
                          ) : isVideo(m.fileName) ? (
                            <video controls preload="metadata" playsInline src={fileDownloadUrl(m.fileId)} className="mb-1 max-h-72 w-full rounded-md bg-black" aria-label={m.fileName} />
                          ) : isImage(m.fileName) ? (
                            <Link to="/files/$id" params={{ id: m.fileId }} className="mb-1 block overflow-hidden rounded-md">
                              <img src={fileDownloadUrl(m.fileId)} alt={m.fileName} loading="lazy" className="max-h-72 w-full object-cover" />
                            </Link>
                          ) : (
                            <Link to="/files/$id" params={{ id: m.fileId }} className={`mb-1 flex items-center gap-3 rounded-md p-2.5 ${mine ? "bg-black/15" : "bg-accent-soft"}`}>
                              <span className="grid size-10 place-items-center rounded-lg bg-surface text-accent"><FileText className="size-5" /></span>
                              <span className="min-w-0 text-sm font-medium"><span className="block truncate">{m.fileName}</span><span className="text-xs opacity-60">Tap to open</span></span>
                            </Link>
                          )
                        ) : null}
                        {!(m.fileId && (m.body === m.fileName || (isAudio(m.fileName) && /^voice-note/i.test(m.body)))) ? <p className="break-words whitespace-pre-wrap">{m.body}{" "}<span className="inline-block w-16" /></p> : <span className="inline-block w-16" />}
                      </>
                    )}
                    <span className="absolute right-2 bottom-1 flex items-center gap-1 text-[11px] opacity-60">
                      {m.pinned ? <Pin className="size-3" /> : null}
                      {m.editedAt ? "edited" : ""} {clock(m.createdAt)}
                      {mine && !m.deleted ? <CheckCheck className="size-4" /> : null}
                    </span>
                    {!m.deleted ? (
                      <button
                        className={`absolute top-0.5 ${mine ? "left-1" : "right-1"} grid size-6 place-items-center rounded-full bg-inherit opacity-0 transition group-hover:opacity-100 focus:opacity-100 max-md:opacity-60`}
                        aria-label="Message options"
                        onClick={(e) => { e.stopPropagation(); setMenu(menu === m.id ? null : m.id); }}
                      >
                        <ChevronDown className="size-4" />
                      </button>
                    ) : null}
                  </div>
                  {m.reactions.length ? (
                    <div className={`absolute -bottom-3.5 flex gap-1 ${mine ? "right-2" : "left-2"}`}>
                      {m.reactions.map((r) => (
                        <button key={r.emoji} onClick={() => react(m.id, r.emoji)} className={`rounded-full border px-1.5 text-xs shadow-sm ${me && r.userIds.includes(me) ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
                          {r.emoji}{r.userIds.length > 1 ? ` ${r.userIds.length}` : ""}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {menu === m.id ? (
                    <div className={`absolute z-20 ${mine ? "right-0" : "left-0"} top-7 w-52 rounded-xl border border-line bg-surface py-1 text-sm text-ink shadow-lg`} onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-between px-2 py-1">
                        {QUICK.map((emoji) => <button key={emoji} className="rounded-full p-1 text-lg hover:bg-surface-2" onClick={() => { react(m.id, emoji); setMenu(null); }}>{emoji}</button>)}
                      </div>
                      <MenuItem icon={<CornerUpLeft className="size-4" />} label="Reply" onClick={() => { setReply(m); setEditing(null); setMenu(null); area.current?.focus(); }} />
                      <MenuItem icon={<Pin className="size-4" />} label={m.pinned ? "Unpin" : "Pin"} onClick={() => { void pinMessage({ data: { messageId: m.id } }).then(refresh); setMenu(null); }} />
                      <MenuItem icon={<FileText className="size-4" />} label="Copy text" onClick={() => { void navigator.clipboard?.writeText(m.body); setMenu(null); toast.success("Copied"); }} />
                      {mine ? <MenuItem icon={<Pencil className="size-4" />} label="Edit" onClick={() => { setEditing(m); setReply(null); setBody(m.body); setMenu(null); area.current?.focus(); }} /> : null}
                      {mine ? <MenuItem danger icon={<Trash2 className="size-4" />} label="Delete" onClick={() => { void deleteMessage({ data: { messageId: m.id } }).then(refresh); setMenu(null); }} /> : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
        {typing.length ? (
          <div className="mt-2 flex"><span className="rounded-2xl rounded-tl-none bg-surface px-3 py-2 shadow-sm ring-1 ring-line"><span className="inline-flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 150}ms` }} />)}</span></span></div>
        ) : null}
      </div>

      {!atBottom ? (
        <button className="absolute right-5 bottom-24 grid size-10 place-items-center rounded-full bg-surface shadow-lg ring-1 ring-line" aria-label="Scroll to latest" onClick={() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })}>
          <ChevronDown className="size-5" />
        </button>
      ) : null}

      {reply || editing ? (
        <div className="flex items-center gap-3 border-t border-line bg-surface-2 px-4 py-2 text-sm">
          <span className="h-9 w-1 rounded bg-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-accent-ink">{editing ? "Editing message" : `Replying to ${reply?.userId === me ? "yourself" : reply?.author}`}</p>
            <p className="truncate text-muted">{(editing ?? reply)?.body}</p>
          </div>
          <button aria-label="Cancel" onClick={() => { setReply(null); setEditing(null); if (editing) setBody(""); }}><X className="size-4" /></button>
        </div>
      ) : null}

      {emojiOpen ? (
        <div className="absolute bottom-16 left-3 z-20 grid w-72 grid-cols-8 gap-1 glass rounded-2xl p-3 shadow-xl" onClick={(e) => e.stopPropagation()}>
          {EMOJI.map((emoji) => (
            <button key={emoji} className="rounded-lg p-1 text-xl hover:bg-surface-2" onClick={() => { setBody((b) => b + emoji); area.current?.focus(); }}>{emoji}</button>
          ))}
        </div>
      ) : null}

      {queue.items.length ? <UploadTray items={queue.items} onCancel={queue.cancel} onRetry={queue.retry} className="max-h-48 overflow-y-auto border-t border-line bg-surface px-3 pt-2" /> : null}
      {recording ? (
        <div className="flex items-center gap-3 border-t border-line bg-surface px-3 py-2.5" role="status">
          <button type="button" onClick={() => stopRecording(false)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label="Discard voice note"><Trash2 className="size-5" /></button>
          <span className="size-2.5 animate-pulse rounded-full bg-red-500" />
          <span className="flex-1 text-sm tabular-nums">Recording {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, "0")}</span>
          <button type="button" onClick={() => stopRecording(true)} className="grid size-11 place-items-center rounded-full bg-accent text-accent-fg hover:bg-accent-hover" aria-label="Send voice note"><SendHorizontal className="size-5" /></button>
        </div>
      ) : null}
      <form className={`${recording ? "hidden" : "flex"} items-end gap-2 border-t border-line bg-surface px-3 py-2.5`} onSubmit={submit}>
        <button type="button" className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label="Emoji" onClick={(e) => { e.stopPropagation(); setEmojiOpen((v) => !v); }}><Smile className="size-6" /></button>
        <div className="relative shrink-0">
          <button type="button" className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label="Attach" aria-expanded={attachOpen} onClick={(e) => { e.stopPropagation(); setAttachOpen((v) => !v); setEmojiOpen(false); }}>
            {queue.active ? <span className="text-[11px] font-semibold">{Math.round((queue.items.filter((i) => i.status !== "done").reduce((sum, i) => sum + i.ratio, 0) / Math.max(1, queue.items.filter((i) => i.status !== "done").length)) * 100)}%</span> : <Paperclip className="size-5" />}
          </button>
          {attachOpen ? (
            <div className="absolute bottom-12 left-0 z-20 w-56 overflow-hidden rounded-2xl border border-line bg-surface py-1 text-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
              <MenuItem icon={<ImageIcon className="size-4 text-accent" />} label="Photos and videos" onClick={() => photoInput.current?.click()} />
              <MenuItem icon={<FileText className="size-4 text-accent" />} label="Document or any file" onClick={() => documentInput.current?.click()} />
              <MenuItem icon={<Camera className="size-4 text-accent" />} label="Camera" onClick={() => cameraInput.current?.click()} />
              <MenuItem icon={<Mic className="size-4 text-accent" />} label="Voice note" onClick={() => void startRecording()} />
            </div>
          ) : null}
          <input ref={photoInput} className="hidden" type="file" multiple accept="image/*,video/*" onChange={(e) => { const list = Array.from(e.target.files ?? []); e.target.value = ""; queueFiles(list); }} />
          <input ref={documentInput} className="hidden" type="file" multiple onChange={(e) => { const list = Array.from(e.target.files ?? []); e.target.value = ""; queueFiles(list); }} />
          <input ref={cameraInput} className="hidden" type="file" accept="image/*" capture="environment" onChange={(e) => { const list = Array.from(e.target.files ?? []); e.target.value = ""; queueFiles(list); }} />
        </div>
        <textarea
          ref={area}
          rows={1}
          value={body}
          onChange={(e) => { setBody(e.target.value); void pulseTyping({ data: { channelId: id } }); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } if (e.key === "Escape") { setReply(null); setEditing(null); } }}
          onPaste={(e) => { const pasted = Array.from(e.clipboardData?.files ?? []); if (pasted.length) { e.preventDefault(); queueFiles(pasted); } }}
          placeholder="Type a message"
          className="max-h-36 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto rounded-3xl [scrollbar-width:none] bg-surface-2 px-4 py-2.5 text-[15px] outline-none placeholder:text-muted"
        />
        <button type="submit" disabled={!body.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-fg transition hover:bg-accent-hover disabled:bg-surface-2 disabled:text-muted" aria-label={editing ? "Save edit" : "Send"}>
          {editing ? <Check className="size-5" /> : <SendHorizontal className="size-5" />}
        </button>
      </form>

      {dragging ? <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-accent/15 backdrop-blur-[1px]"><p className="rounded-2xl border-2 border-dashed border-accent bg-surface px-6 py-4 font-medium">Drop files to send them</p></div> : null}
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2 ${danger ? "text-red-600" : ""}`} onClick={onClick}>
      {icon}{label}
    </button>
  );
}

