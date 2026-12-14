import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Popover from "@radix-ui/react-popover";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Bell, CheckCheck, Moon, Palette, RefreshCw, Sparkles, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { shortStamp } from "@/lib/workspace/format";
import { getMotion, replayIntro, setMotion } from "@/lib/motion";
import { loadNotifications, readAllNotifications, readNotification } from "@/server/fns";

// Bell with a dropdown of the latest notifications.
export function NotificationBell({ unread }: { unread: number }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const notes = useQuery({ queryKey: ["notes"], queryFn: () => loadNotifications(), enabled: open });
  const rows = (notes.data ?? []).slice(0, 6);
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger aria-label="Notifications" className="relative cursor-pointer rounded-full p-2 outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent">
        <Bell className="size-4" />
        {unread > 0 ? <span className="absolute top-1 right-1 size-2 rounded-full bg-accent" /> : null}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-[22rem] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-surface p-2 text-ink shadow-xl">
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-sm font-semibold">Notifications</p>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
              onClick={async () => { await readAllNotifications(); await client.invalidateQueries(); }}
            >
              <CheckCheck className="size-3.5" aria-hidden /> Mark all as read
            </button>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <div className="max-h-80 overflow-y-auto">
            {notes.isPending ? <p className="px-3 py-6 text-center text-sm text-muted">Loading…</p> : null}
            {!notes.isPending && rows.length === 0 ? (
              <div className="px-3 py-8 text-center text-sm text-muted">
                <span className="mx-auto mb-2 grid size-10 place-items-center rounded-full bg-accent-soft text-accent-ink"><Bell className="size-5" aria-hidden /></span>
                You are caught up.
              </div>
            ) : null}
            {rows.map((note) => (
              <DropdownMenu.Item
                key={note.id}
                onSelect={async () => {
                  await readNotification({ data: { id: note.id } });
                  await client.invalidateQueries();
                  if (note.href) window.location.assign(note.href);
                }}
                className="flex cursor-pointer gap-3 rounded-xl px-3 py-2.5 outline-none data-[highlighted]:bg-surface-2"
              >
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${note.readAt ? "bg-line" : "bg-accent"}`} aria-hidden />
                <span className="min-w-0">
                  <span className={`block truncate text-sm ${note.readAt ? "text-muted" : "font-medium"}`}>{note.title}</span>
                  <span className="block truncate text-xs text-muted">{note.body} · {shortStamp(note.createdAt)}</span>
                </span>
              </DropdownMenu.Item>
            ))}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild>
            <Link to="/notifications" className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium outline-none data-[highlighted]:bg-surface-2">
              View all <ArrowRight className="size-4" aria-hidden />
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// Quick appearance popover: light or dark, plus motion.
// Two-button Light/Dark switch for the header. Same storage key as the Appearance menu.
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(document.documentElement.classList.contains("dark"));
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => watch.disconnect();
  }, []);
  function set(next: boolean) {
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("pin-theme", next ? "dark" : "light"); } catch { /* private mode */ }
    setDark(next);
  }
  const seg = (on: boolean) => `inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors ${on ? "bg-ink text-bg" : "text-muted hover:text-ink"}`;
  return (
    <div className="hidden items-center gap-0.5 rounded-full border border-line bg-surface/70 p-0.5 lg:flex" role="group" aria-label="Theme">
      <button type="button" className={seg(!dark)} aria-pressed={!dark} onClick={() => set(false)}><Sun className="size-3.5" aria-hidden /> Light</button>
      <button type="button" className={seg(dark)} aria-pressed={dark} onClick={() => set(true)}><Moon className="size-3.5" aria-hidden /> Dark</button>
    </div>
  );
}

export function ThemePopover() {
  const [dark, setDark] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setReduced(getMotion() === "reduced");
  }, []);
  function theme(next: boolean) {
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("pin-theme", next ? "dark" : "light"); } catch { /* private mode */ }
    setDark(next);
  }
  const seg = (active: boolean) => `inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors ${active ? "bg-ink text-bg" : "text-muted hover:text-ink"}`;
  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Appearance" className="cursor-pointer rounded-full p-2 outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent">
        <Palette className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-72 rounded-2xl border border-line bg-surface p-4 text-ink shadow-xl">
          <p className="mb-2 text-xs font-semibold text-muted">Appearance</p>
          <div className="flex gap-1 rounded-full bg-surface-2 p-1" role="group" aria-label="Theme">
            <button type="button" className={seg(!dark)} onClick={() => theme(false)}><Sun className="size-4" aria-hidden /> Light</button>
            <button type="button" className={seg(dark)} onClick={() => theme(true)}><Moon className="size-4" aria-hidden /> Dark</button>
          </div>
          <p className="mt-4 mb-2 text-xs font-semibold text-muted">Motion</p>
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2"><Sparkles className="size-4 text-muted" aria-hidden /> Reduce motion</span>
            <span className="relative inline-flex items-center">
              <input type="checkbox" className="peer sr-only" checked={reduced} onChange={(e) => { setReduced(e.target.checked); setMotion(e.target.checked ? "reduced" : "full"); }} />
              <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
              <span className="absolute left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
          </label>
          <button type="button" className="mt-3 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-line text-sm font-medium hover:bg-surface-2" onClick={replayIntro}>
            <RefreshCw className="size-4" aria-hidden /> Replay intro animation
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
