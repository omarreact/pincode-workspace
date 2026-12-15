import { UserAvatar } from "@/components/user-avatar";
import { useNavigate } from "@tanstack/react-router";
import { Ban, Check, Cloud, ClipboardCopy, Download, FileUp, Globe, History, Loader2, MessageSquareText, RotateCw, Send, Shield, Trash2, Users, Video, Wifi, X, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, Empty, Modal, Page } from "@/components/ui";
import { saveToDrive, shareDriveFile } from "@/lib/drive";
import { fmt, pairCode, useNearby, type Peer, type Transfer } from "@/lib/nearby/provider";
import { errText } from "@/lib/workspace/format";
import { createMeeting } from "@/server/fns";


function rate(bytesPerSecond?: number) {
  if (!bytesPerSecond || bytesPerSecond < 1) return "";
  return `${fmt(bytesPerSecond)}/s`;
}
function eta(t: Transfer) {
  if (!t.speed || t.speed < 1 || !t.size) return "";
  const seconds = Math.max(0, Math.round((t.size - t.done) / t.speed));
  if (seconds < 60) return `${seconds}s left`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s left`;
}
function ago(ms: number) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(ms).toLocaleDateString();
}

function Radar({ peers, dropTarget, setDropTarget, onPick, onDropFiles }: {
  peers: Peer[];
  dropTarget: string | null;
  setDropTarget: (id: string | null) => void;
  onPick: (p: Peer) => void;
  onDropFiles: (p: Peer, files: File[]) => void;
}) {
  const near = peers.filter((p) => p.nearby);
  const far = peers.filter((p) => !p.nearby);
  const place = (list: Peer[], radius: number, offset: number) =>
    list.map((p, i) => {
      const angle = (i / Math.max(list.length, 1)) * Math.PI * 2 + offset;
      return { p, x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius * 0.82 };
    });
  const dots = [...place(near, 24, -Math.PI / 2), ...place(far, 40, -Math.PI / 2 + 0.5)];
  return (
    <div className="relative mx-auto aspect-[16/10] w-full max-w-3xl overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-accent-soft/60 to-surface">
      {[0, 1, 2].map((i) => (
        <span key={i} className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[16%] -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border border-accent/40" style={{ animationDuration: "3.2s", animationDelay: `${i * 1.05}s` }} />
      ))}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-fg shadow-lg"><Wifi className="size-6" /></span>
        <p className="mt-1 text-[11px] font-medium text-muted">You</p>
      </div>
      <span className="absolute top-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-2.5 py-1 text-[11px] text-muted backdrop-blur"><Wifi className="size-3" /> same network (inner ring)</span>
      <span className="absolute top-3 right-4 inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-2.5 py-1 text-[11px] text-muted backdrop-blur"><Globe className="size-3" /> elsewhere</span>
      {dots.map(({ p, x, y }) => (
        <button
          key={p.userId}
          className={`absolute -translate-x-1/2 -translate-y-1/2 text-center transition-transform hover:scale-110 ${dropTarget === p.userId ? "scale-125" : ""}`}
          style={{ left: `${x}%`, top: `${y}%` }}
          onClick={() => onPick(p)}
          onDragOver={(e) => { e.preventDefault(); setDropTarget(p.userId); }}
          onDragLeave={() => setDropTarget(null)}
          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setDropTarget(null); onDropFiles(p, [...e.dataTransfer.files]); }}
          title={`Send a file to ${p.name}`}
        >
          <span className={`inline-block rounded-full shadow-md ring-4 ${dropTarget === p.userId ? "ring-accent" : "ring-surface"}`}>
            <UserAvatar userId={p.userId} name={p.name} size={48} online />
          </span>
          <span className="mt-1 block max-w-24 truncate text-[11px] font-medium">{p.name.split(" ")[0]}</span>
        </button>
      ))}
      {peers.length === 0 ? <p className="absolute inset-x-0 bottom-5 text-center text-sm text-muted">Waiting for teammates to come online…</p> : null}
    </div>
  );
}

export function NearbyPage() {
  const { peers, offline, relay, transfers, error, sendFile, sendText, accept, decline, retry, cancel, history, clearHistory } = useNearby();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const pickFor = useRef<Peer[]>([]);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [pageDrag, setPageDrag] = useState(false);
  const [textTo, setTextTo] = useState<Peer | null>(null);
  const [text, setText] = useState("");
  const [tab, setTab] = useState<"live" | "history">("live");
  const [qrOpen, setQrOpen] = useState(false);
  const [qr, setQr] = useState("");
  useEffect(() => {
    if (!qrOpen) return;
    void import("qrcode").then((m) => m.toDataURL(`${window.location.origin}${window.location.pathname}`, { margin: 1, width: 240 })).then(setQr).catch(() => setQr(""));
  }, [qrOpen]);

  const sentBytes = useMemo(() => transfers.filter((t) => t.dir === "send" && t.state === "done" && t.kind !== "text").reduce((a, t) => a + t.size, 0), [transfers]);
  const gotBytes = useMemo(() => transfers.filter((t) => t.dir === "receive" && t.state === "done" && t.kind !== "text").reduce((a, t) => a + t.size, 0), [transfers]);
  const activeCount = transfers.filter((t) => t.state === "active" || t.state === "waiting").length;

  function choose(list: Peer[]) {
    pickFor.current = list;
    input.current?.click();
  }
  function sendTo(list: Peer[], files: File[]) {
    if (!files.length) return;
    for (const p of list) for (const f of files) void sendFile(p, f);
    toast.success(`Sending ${files.length} ${files.length === 1 ? "file" : "files"} to ${list.length === 1 ? list[0].name : `${list.length} people`}…`);
  }
  async function call(p: Peer) {
    try {
      const m = await createMeeting({ data: { title: `Call with ${p.name}`, invite: [p.userId] } });
      await navigate({ to: "/meet/$code", params: { code: m.id }, search: { audio: undefined } });
    } catch (e) {
      toast.error(errText(e));
    }
  }

  const finished = transfers.filter((t) => ["done", "failed", "declined", "cancelled"].includes(t.state));

  return (
    <Page title="Nearby share" lede="Send files and messages straight to any teammate who is online, on your Wi-Fi or anywhere else. Nothing is stored on the server.">
      <div
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setPageDrag(true); } }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setPageDrag(false); }}
        onDrop={(e) => {
          e.preventDefault();
          setPageDrag(false);
          const files = [...e.dataTransfer.files];
          if (peers.length === 1) sendTo(peers, files);
          else if (files.length) toast.info("Drop the file onto a person to choose who gets it.");
        }}
        className="relative"
      >
        <input
          ref={input}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            sendTo(pickFor.current, files);
          }}
        />
        {error ? <div className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div> : null}

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: <Users className="size-4" />, label: "Online now", value: String(peers.length) },
            { icon: <Zap className="size-4" />, label: "Active transfers", value: String(activeCount) },
            { icon: <FileUp className="size-4" />, label: "Sent this session", value: sentBytes ? fmt(sentBytes) : "0 B" },
            { icon: <Download className="size-4" />, label: "Received", value: gotBytes ? fmt(gotBytes) : "0 B" },
          ].map((s) => (
            <div key={s.label} className="glass rounded-2xl p-3">
              <p className="flex items-center gap-1.5 text-xs text-muted">{s.icon} {s.label}</p>
              <p className="mt-1 text-xl font-semibold">{s.value}</p>
            </div>
          ))}
        </div>

        <Radar peers={peers} dropTarget={dropTarget} setDropTarget={setDropTarget} onPick={(p) => choose([p])} onDropFiles={(p, files) => sendTo([p], files)} />
        <p className="mt-2 text-center text-xs text-muted">
          Click a person or drop files onto them.{" "}
          {relay === true ? <span className="inline-flex items-center gap-1 text-emerald-600"><Shield className="size-3" /> Encrypted relay ready for other networks</span> : relay === false ? "Direct connections only" : ""}
        </p>

        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">People online</h2>
            <Button variant="outline" className="h-8 text-xs" onClick={() => setQrOpen(true)}>Open on your phone</Button>
            {peers.length > 1 ? <Button variant="outline" className="h-8 text-xs" onClick={() => choose(peers)}><Send className="size-3.5" /> Send to everyone ({peers.length})</Button> : null}
          </div>
          {peers.length === 0 ? (
            <Empty title="Nobody else is online" body="Teammates show up here the moment they open the workspace. They do not need to be on this page." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {peers.map((p) => (
                <li
                  key={p.userId}
                  onDragOver={(e) => { e.preventDefault(); setDropTarget(p.userId); }}
                  onDragLeave={() => setDropTarget(null)}
                  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setDropTarget(null); sendTo([p], [...e.dataTransfer.files]); }}
                  className={`rounded-2xl border p-3 transition ${dropTarget === p.userId ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar userId={p.userId} name={p.name} size={44} online />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="flex items-center gap-1 text-xs text-muted">{p.nearby ? <><Wifi className="size-3" /> Same network</> : <><Globe className="size-3" /> Other network</>}</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button className="pin-btn-primary inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-semibold" onClick={() => choose([p])}><Send className="size-3.5" /> File</button>
                    <button className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line text-xs font-medium hover:bg-surface-2" onClick={() => { setTextTo(p); setText(""); }}><MessageSquareText className="size-3.5" /> Text</button>
                    <button className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line text-xs font-medium hover:bg-surface-2" onClick={() => void call(p)}><Video className="size-3.5" /> Call</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {offline.length > 0 ? <p className="mt-3 text-xs text-muted">Offline: {offline.slice(0, 12).map((p) => p.name).join(", ")}{offline.length > 12 ? ` and ${offline.length - 12} more` : ""}.</p> : null}
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            {([["live", "Transfers", Zap], ["history", "History", History]] as const).map(([k, label, Icon]) => (
              <button key={k} onClick={() => setTab(k)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${tab === k ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2"}`}>
                <Icon className="size-4" /> {label}{k === "live" && transfers.length ? ` (${transfers.length})` : ""}
              </button>
            ))}
            {tab === "history" && history.length ? <button className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-ink" onClick={clearHistory}><Trash2 className="size-3.5" /> Clear</button> : null}
            {tab === "live" && finished.length ? <span className="ml-auto text-xs text-muted">{finished.length} finished</span> : null}
          </div>

          {tab === "live" ? (
            transfers.length === 0 ? (
              <Empty title="No transfers yet" body="Pick a person above to send your first file or message." />
            ) : (
              <ul className="space-y-2">
                {transfers.map((t) => (
                  <li key={t.id} className="glass rounded-2xl p-4">
                    <div className="flex items-center gap-3">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${t.dir === "send" ? "bg-accent-soft text-accent" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"}`}>
                        {t.kind === "text" ? <MessageSquareText className="size-5" /> : t.dir === "send" ? <Send className="size-5" /> : <Download className="size-5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.kind === "text" ? (t.dir === "send" ? "Message sent" : "Message received") : t.name}</p>
                        <p className="text-xs text-muted">
                          {t.dir === "send" ? "To" : "From"} {t.peerName}
                          {t.kind !== "text" && (t.state === "waiting" || t.state === "pending" || t.state === "active") ? ` · code ${pairCode(t.id)}` : ""}
                          {t.size && t.kind !== "text" ? ` · ${fmt(t.size)}` : ""}
                          {t.state === "active" && t.size ? ` · ${Math.round((t.done / t.size) * 100)}%` : ""}
                          {t.state === "active" && t.speed ? ` · ${rate(t.speed)} · ${eta(t)}` : ""}
                          {t.state === "waiting" ? (t.note ? ` · ${t.note}${t.size ? ` (${Math.round((t.done / t.size) * 100)}% done)` : ""}` : t.dir === "send" ? " · waiting for them…" : " · connecting…") : ""}
                          {t.state === "pending" ? " · wants to send you this" : ""}
                          {t.state === "declined" ? " · declined" : ""}
                          {t.state === "cancelled" ? " · cancelled" : ""}
                          {t.state === "failed" ? ` · ${t.error ?? "failed"}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {t.state === "pending" && t.dir === "receive" ? (
                          <>
                            <button className="pin-btn-primary inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-sm font-semibold" onClick={() => void accept(t.id)}><Download className="size-4" /> Accept</button>
                            <button className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-sm" onClick={() => decline(t.id)}><X className="size-4" /> Decline</button>
                          </>
                        ) : t.state === "active" || t.state === "waiting" ? (
                          <>
                            <Loader2 className="size-5 animate-spin text-muted" />
                            <button className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-xs hover:bg-surface-2" onClick={() => cancel(t.id)}><Ban className="size-3.5" /> Cancel</button>
                          </>
                        ) : t.state === "failed" || t.state === "cancelled" || t.state === "declined" ? (
                          t.dir === "send" && (t.file || t.kind === "text") ? <button className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-sm" onClick={() => retry(t)}><RotateCw className="size-4" /> {t.resumable ? "Resume" : "Retry"}</button> : null
                        ) : t.state === "done" ? (
                          <>
                            {t.dir === "receive" && t.blob && !t.drive ? (
                              <button className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-xs hover:bg-surface-2" onClick={() => void saveToDrive(t.blob as Blob, t.name, "Received files").then((r) => { toast.success("Saved to your Google Drive."); void shareDriveFile(r.id); }).catch((e) => toast.error(errText(e)))}><Cloud className="size-3.5" /> Save to Drive</button>
                            ) : null}
                            {t.drive ? <a className="text-xs text-accent underline" href={t.drive} target="_blank" rel="noreferrer">Open in Drive</a> : null}
                            <Check className="size-5 text-ok" />
                          </>
                        ) : null}
                      </div>
                    </div>
                    {t.kind === "text" && t.text ? (
                      <div className="mt-3 flex items-start justify-between gap-3 rounded-xl bg-surface-2 p-3 text-sm">
                        <p className="min-w-0 break-words whitespace-pre-wrap">{t.text}</p>
                        <button className="shrink-0 text-muted hover:text-ink" aria-label="Copy message" onClick={() => void navigator.clipboard?.writeText(t.text ?? "").then(() => toast.success("Copied"))}><ClipboardCopy className="size-4" /></button>
                      </div>
                    ) : null}
                    {t.state === "active" && t.size ? (
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.min(100, (t.done / t.size) * 100)}%` }} />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )
          ) : history.length === 0 ? (
            <Empty title="No history yet" body="Finished transfers are remembered on this device for quick reference." />
          ) : (
            <ul className="divide-y divide-line glass rounded-2xl">
              {history.map((h) => (
                <li key={h.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  {h.dir === "send" ? <Send className="size-4 text-accent" /> : <Download className="size-4 text-emerald-600" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{h.kind === "text" ? (h.text ?? "Message") : h.name}</span>
                    <span className="text-xs text-muted">{h.dir === "send" ? "To" : "From"} {h.peerName}{h.size && h.kind !== "text" ? ` · ${fmt(h.size)}` : ""} · {ago(h.at)}</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${h.state === "done" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-surface-2 text-muted"}`}>{h.state}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {pageDrag ? (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-3xl bg-accent/10 backdrop-blur-[1px]">
            <p className="rounded-2xl border-2 border-dashed border-accent bg-surface px-6 py-4 font-medium">{peers.length === 1 ? `Drop to send to ${peers[0].name}` : "Drop the files onto a person"}</p>
          </div>
        ) : null}
      </div>

      <Modal open={qrOpen} title="Open Nearby share on your phone" onClose={() => setQrOpen(false)}>
        <div className="grid place-items-center gap-3 text-center">
          {qr ? <img src={qr} alt="QR code for this page" className="size-60 rounded-lg border border-line bg-white p-2" /> : <Loader2 className="size-6 animate-spin" />}
          <p className="text-sm text-muted">Scan with your phone camera, then sign in. Both devices must be signed in to the workspace before they appear in each other&apos;s list.</p>
        </div>
      </Modal>
      <Modal open={Boolean(textTo)} title={`Message ${textTo?.name ?? ""}`} onClose={() => setTextTo(null)}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (textTo && text.trim()) {
              void sendText(textTo, text.trim());
              setTextTo(null);
              setText("");
            }
          }}
        >
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={8000}
            placeholder="Paste a link, a snippet or a note. It goes straight to their screen."
            className="w-full rounded-xl border border-line bg-surface-2 p-3 text-sm outline-none focus:border-accent"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTextTo(null)}>Cancel</Button>
            <Button type="submit" disabled={!text.trim()}><Send className="size-4" /> Send</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
