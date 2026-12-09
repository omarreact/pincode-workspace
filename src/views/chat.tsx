import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Empty, Field, Input, Page, Select } from "@/components/ui";
import { errText, shortStamp } from "@/lib/workspace/format";
import { uploadInChunks } from "@/lib/workspace/transfer";
import { boot, createChannel, createDm, deleteMessage, editMessage, listMembers, loadChannels, openChannel, pinMessage, pulseTyping, reactMessage, sendMessage, syncChannel } from "@/server/fns";

export function ChatIndex({ scope }: { scope?: string }) {
  const client = useQueryClient();
  const channels = useQuery({ queryKey: ["channels", scope ?? "all"], queryFn: () => loadChannels({ data: { scope: scope === "announcements" ? "channel" : scope } }) });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers() });
  const [name, setName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [dm, setDm] = useState("");
  const rows = (channels.data ?? []).filter((channel) => scope !== "announcements" || channel.name === "announcements");

  return (
    <Page title={scope === "dm" ? "Direct messages" : scope === "project" ? "Project channels" : scope === "announcements" ? "Announcements" : "Team chat"} lede="Messages are stored in the workspace database and stay after a refresh.">
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-2">
          {rows.map((channel) => (
            <Link key={channel.id} to="/chat/$id" params={{ id: channel.id }} className="flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2 text-sm">
              <span>
                <span className="block font-medium">{channel.display}</span>
                <span className="text-xs text-muted">{channel.description || channel.kind}{channel.isPrivate ? " · private" : ""}</span>
              </span>
              {channel.unread ? <Badge tone="accent">{channel.unread}</Badge> : null}
            </Link>
          ))}
          {rows.length === 0 ? <Empty title="No conversations" body="Create a channel or start a direct message." /> : null}
        </div>
        <div className="space-y-4">
          <form className="space-y-2 rounded-lg border border-line bg-surface p-4" onSubmit={async (event) => {
            event.preventDefault();
            try {
              const created = await createChannel({ data: { name, isPrivate } });
              setName("");
              toast.success("Channel created.");
              await client.invalidateQueries({ queryKey: ["channels"] });
              return created;
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <h2 className="text-sm font-semibold">New channel</h2>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="channel-name" required />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} /> Private</label>
            <Button type="submit">Create</Button>
          </form>
          <form className="space-y-2 rounded-lg border border-line bg-surface p-4" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await createDm({ data: { userIds: [dm] } });
              toast.success("Conversation ready.");
              await client.invalidateQueries({ queryKey: ["channels"] });
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <h2 className="text-sm font-semibold">Direct message</h2>
            <Select value={dm} onChange={(event) => setDm(event.target.value)} required>
              <option value="">Choose a teammate</option>
              {(members.data ?? []).filter((member) => member.status === "active").map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
            </Select>
            <Button type="submit" variant="outline">Open</Button>
          </form>
        </div>
      </div>
    </Page>
  );
}

export function ChatRoom({ id }: { id: string }) {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const room = useQuery({ queryKey: ["channel", id], queryFn: () => openChannel({ data: { id } }) });
  const [body, setBody] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [link, setLink] = useState<"connecting" | "live" | "polling" | "offline">("connecting");
  const [progress, setProgress] = useState<number | null>(null);
  const seen = useRef("");
  const fingerprint = useRef("");
  const mode = useRef(link);
  mode.current = link;
  const data = room.data;
  const me = session.data?.member?.userId;

  useEffect(() => {
    let stopped = false;
    let source: EventSource | null = null;
    let poll = 0;
    const apply = async (mode: "live" | "polling") => {
      try {
        const sync = await syncChannel({ data: { id, after: seen.current || undefined } });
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

  useEffect(() => {
    const box = document.getElementById("chat-end");
    box?.scrollIntoView({ block: "end" });
  }, [data?.messages.length]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      if (editing) {
        await editMessage({ data: { messageId: editing, body } });
        setEditing(null);
      } else {
        await sendMessage({ data: { channelId: id, body, replyToId: reply || undefined } });
        setReply(null);
      }
      setBody("");
      await client.invalidateQueries({ queryKey: ["channel", id] });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  if (room.isError) return <Empty title="Conversation unavailable" body={errText(room.error)} />;

  return (
    <Page title={data?.channel.display ?? "Chat"} lede={data?.channel.description || "Messages stay in the database. Live updates use server events, and fall back to polling if the stream drops."}>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{link === "live" ? "Live" : link === "polling" ? "Polling" : link === "offline" ? "Disconnected" : "Connecting"}</span>
        {(data?.people ?? []).map((person) => <span key={person.userId}>{person.name}{person.online ? " · online" : ""}</span>)}
      </div>
      <Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search this conversation" />
      <div className="max-h-[60vh] space-y-3 overflow-y-auto rounded-lg border border-line bg-surface p-3">
        {(data?.messages ?? []).filter((message) => message.pinned).map((message) => (
          <p key={`pin-${message.id}`} className="rounded-md bg-accent-soft px-2 py-1 text-xs text-accent">Pinned · {message.author}: {message.body}</p>
        ))}
        {(data?.messages ?? []).filter((message) => !filter.trim() || `${message.author} ${message.body} ${message.fileName ?? ""}`.toLowerCase().includes(filter.trim().toLowerCase())).map((message) => (
          <article key={message.id} className="text-sm">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium">{message.author}</span>
              <span className="text-xs text-muted">{shortStamp(message.createdAt)}{message.editedAt ? " · edited" : ""}</span>
            </div>
            {message.deleted ? <p className="text-muted">Message removed. The audit entry remains.</p> : <p className="whitespace-pre-wrap">{message.body}</p>}
            {message.fileId && message.fileName ? <Link to="/files/$id" params={{ id: message.fileId }} className="text-xs text-accent">{message.fileName}</Link> : null}
            <div className="mt-1 flex flex-wrap gap-2 text-xs">
              {message.reactions.map((reaction) => (
                <button key={reaction.emoji} className="rounded-full bg-surface-2 px-2" onClick={() => void reactMessage({ data: { messageId: message.id, emoji: reaction.emoji } }).then(() => client.invalidateQueries({ queryKey: ["channel", id] }))}>
                  {reaction.emoji} {reaction.userIds.length}
                </button>
              ))}
              {!message.deleted ? (
                <>
                  <button onClick={() => { setReply(message.id); }}>Reply</button>
                  <button onClick={() => void reactMessage({ data: { messageId: message.id, emoji: "👍" } }).then(() => client.invalidateQueries({ queryKey: ["channel", id] }))}>React</button>
                  <button onClick={() => void pinMessage({ data: { messageId: message.id } }).then(() => client.invalidateQueries({ queryKey: ["channel", id] }))}>Pin</button>
                  {message.userId === me ? <button onClick={() => { setEditing(message.id); setBody(message.body); }}>Edit</button> : null}
                  {message.userId === me ? <button onClick={() => void deleteMessage({ data: { messageId: message.id } }).then(() => client.invalidateQueries({ queryKey: ["channel", id] }))}>Delete</button> : null}
                </>
              ) : null}
            </div>
          </article>
        ))}
        <div id="chat-end" />
      </div>
      {(data?.typing ?? []).length ? <p className="mt-2 text-xs text-muted">{data?.typing.map((person) => person.name).join(", ")} typing…</p> : null}
      {reply ? <p className="mt-2 text-xs text-muted">Replying <button onClick={() => setReply(null)}>cancel</button></p> : null}
      <form className="mt-3 flex gap-2" onSubmit={submit}>
        <Input
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            void pulseTyping({ data: { channelId: id } });
          }}
          placeholder="Write a message. @NameWithoutSpaces or @all"
        />
        <label className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line px-3 text-sm">
          {progress != null ? `${Math.round(progress * 100)}%` : "File"}
          <input className="hidden" type="file" onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            try {
              setProgress(0);
              const uploaded = await uploadInChunks(file, { category: "chat-files" }, setProgress);
              await sendMessage({ data: { channelId: id, body: body || file.name, fileId: uploaded.id } });
              setBody("");
              await client.invalidateQueries({ queryKey: ["channel", id] });
            } catch (error) {
              toast.error(errText(error));
            } finally {
              setProgress(null);
            }
          }} />
        </label>
        <Button type="submit">Send</Button>
      </form>
      <Field label=""><span /></Field>
    </Page>
  );
}
