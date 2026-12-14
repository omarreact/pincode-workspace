import { Check, Download, Globe, Loader2, RotateCw, Send, Wifi, X } from "lucide-react";
import { useRef } from "react";
import { Empty, Page } from "@/components/ui";
import { fmt, useNearby } from "@/lib/nearby/provider";

export function NearbyPage() {
  const { peers, offline, relay, transfers, error, sendFile, accept, decline, retry } = useNearby();
  const pickFor = useRef<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const peer = peers.find((p) => p.userId === pickFor.current);
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (peer) for (const f of files) void sendFile(peer, f);
  }

  return (
    <Page title="Nearby share" lede="Send files straight to any teammate who has this page open — on your Wi-Fi or anywhere else. Files go device to device and are never stored on the server.">
      <input ref={input} type="file" multiple className="hidden" onChange={onPick} />
      {error ? <div className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div> : null}

      {relay === false ? (
        <div className="mb-4 rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-muted">
          Direct connection mode. Transfers between different networks may fail behind strict firewalls until a relay is enabled by an admin.
        </div>
      ) : null}

      {[
        { key: "near", title: "On your network", icon: <Wifi className="size-4" />, list: peers.filter((p) => p.nearby), empty: "No one on your network yet. Ask a teammate on the same Wi-Fi to open this page." },
        { key: "far", title: "Online elsewhere", icon: <Globe className="size-4" />, list: peers.filter((p) => !p.nearby), empty: "No other teammates are online right now." },
      ].map((group) => (
        <section key={group.key} className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">{group.icon} {group.title}</h2>
          {group.list.length === 0 ? (
            <Empty title="Nobody here" body={group.empty} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.list.map((p) => (
                <li key={p.userId} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
                  <span className="min-w-0 truncate text-sm font-medium">{p.name}</span>
                  <button
                    className="pin-btn-primary inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold"
                    onClick={() => {
                      pickFor.current = p.userId;
                      input.current?.click();
                    }}
                  >
                    <Send className="size-4" /> Send file
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {offline.length > 0 ? (
        <p className="mb-8 text-xs text-muted">Offline: {offline.slice(0, 12).map((p) => p.name).join(", ")}{offline.length > 12 ? ` and ${offline.length - 12} more` : ""}. They appear above as soon as they open Nearby share.</p>
      ) : null}

      {transfers.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ink">Transfers</h2>
          <ul className="space-y-2">
            {transfers.map((t) => (
              <li key={t.id} className="rounded-lg border border-line bg-surface p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-muted">
                      {t.dir === "send" ? "To" : "From"} {t.peerName}
                      {t.size ? ` · ${fmt(t.size)}` : ""}
                      {t.state === "active" && t.size ? ` · ${Math.round((t.done / t.size) * 100)}%` : ""}
                      {t.state === "waiting" ? (t.dir === "send" ? " · waiting for them to accept…" : " · connecting…") : ""}
                      {t.state === "declined" ? " · declined" : ""}
                      {t.state === "failed" ? ` · ${t.error ?? "failed"}` : ""}
                    </p>
                  </div>
                  {t.state === "pending" && t.dir === "receive" ? (
                    <div className="flex gap-2">
                      <button className="pin-btn-primary inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-sm font-semibold" onClick={() => void accept(t.id)}><Download className="size-4" /> Accept</button>
                      <button className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-sm" onClick={() => decline(t.id)}><X className="size-4" /> Decline</button>
                    </div>
                  ) : t.state === "failed" && t.dir === "send" && t.file ? (
                    <button className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-line px-3 text-sm" onClick={() => retry(t)}><RotateCw className="size-4" /> Retry</button>
                  ) : t.state === "done" ? (
                    <Check className="size-5 text-ok" />
                  ) : t.state === "active" || t.state === "waiting" ? (
                    <Loader2 className="size-5 animate-spin text-muted" />
                  ) : null}
                </div>
                {t.state === "active" && t.size ? (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full bg-accent transition-[width]" style={{ width: `${Math.min(100, (t.done / t.size) * 100)}%` }} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
