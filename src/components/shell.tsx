import { native } from "@/lib/native-bridge";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Archive,
  ChevronDown,
  Bell,
  Bug,
  Calendar,
  CheckSquare,
  CircleDot,
  Columns3,
  Copy,
  FileText,
  Flag,
  FolderKanban,
  FolderOpen,
  GanttChart,
  Github,
  HeartPulse,
  Server,
  LayoutDashboard,
  List,
  Menu,
  MessageSquare,
  Moon,
  NotebookPen,
  ChevronLeft,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  Shield,
  Star,
  Sun,
  Timer,
  Trash2,
  Users,
  Video,
  Wifi,
  BookOpen,
  X,
  Code2,
  LifeBuoy,
  Palette,
  Network,
  Rocket,
  KeyRound,
  Briefcase,
  BarChart3,
  Store,
  Sparkles,
  ImageIcon,
  HardDrive,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { RevealController } from "@/components/reveal";
import { NotificationBell, ThemePopover } from "@/components/header-menus";
import { UserAvatar } from "@/components/user-avatar";
import { UserButton } from "@/lib/auth/gates";
import { canManageProjects, canWrite, isAdmin } from "@/lib/workspace/pure";
import { useUi } from "@/lib/workspace/ui-store";
import { errText, minutesLabel, PRIORITIES, PROJECT_STATUSES, ROLE_LABEL, TASK_STATUSES } from "@/lib/workspace/format";
import { boot, createProject, getMyAvatar, myHostingAccess, myInfraAccess, createTask, listMembers, loadProjects, stopTimer } from "@/server/fns";
import { Badge, Button, Field, Input, Modal, Select, SkeletonPage, Textarea } from "./ui";
import { BrandLockup, BrandMark } from "./brand";
import { NearbyProvider } from "@/lib/nearby/provider";
import { askNotificationPermission, installSoundUnlock, playSound, showSystemNotification } from "@/lib/sound";

export type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; search?: Record<string, string>; admin?: boolean; hosting?: boolean; infra?: boolean };

const GROUP_ICON: Record<string, LucideIcon> = {
  Workspace: LayoutDashboard,
  Projects: FolderKanban,
  Work: CheckSquare,
  Communication: MessageSquare,
  Files: FolderOpen,
  Knowledge: BookOpen,
  Development: Code2,
  Team: Users,
  Help: LifeBuoy,
  Administration: Shield,
  Infrastructure: Network,
};

export const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { to: "/dashboard", label: "My Dashboard", icon: Users, search: { scope: "mine" } },
      { to: "/notifications", label: "Notifications", icon: Bell },
      { to: "/activity", label: "Activity Feed", icon: Activity },
      { to: "/reports", label: "Reports", icon: GanttChart },
      { to: "/trash", label: "Deleted items", icon: Trash2 },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    label: "Projects",
    items: [
      { to: "/projects", label: "All Projects", icon: FolderKanban },
      { to: "/projects", label: "Active", icon: CircleDot, search: { status: "active" } },
      { to: "/projects", label: "Archived", icon: Archive, search: { status: "archived" } },
      { to: "/projects", label: "Templates", icon: Copy, search: { view: "templates" } },
      { to: "/milestones", label: "Milestones", icon: Flag },
    ],
  },
  {
    label: "Work",
    items: [
      { to: "/tasks", label: "My Tasks", icon: CheckSquare, search: { mine: "1" } },
      { to: "/tasks", label: "All Tasks", icon: List },
      { to: "/board", label: "Kanban", icon: Columns3 },
      { to: "/calendar", label: "Calendar", icon: Calendar },
      { to: "/roadmap", label: "Roadmap", icon: GanttChart },
      { to: "/tasks", label: "Bug Tracker", icon: Bug, search: { kind: "bug" } },
      { to: "/time", label: "Time Tracking", icon: Timer },
    ],
  },
  {
    label: "Communication",
    items: [
      { to: "/chat", label: "Team Chat", icon: MessageSquare },
      { to: "/meet", label: "Meetings", icon: Video },
      { to: "/chat", label: "Project Channels", icon: FolderOpen, search: { scope: "project" } },
      { to: "/chat", label: "Direct Messages", icon: Users, search: { scope: "dm" } },
      { to: "/chat", label: "Announcements", icon: Bell, search: { scope: "announcements" } },
      { to: "/knowledge", label: "Meeting Notes", icon: FileText, search: { category: "meeting" } },
    ],
  },
  {
    label: "Files",
    items: [
      { to: "/files", label: "File Manager", icon: FolderOpen },
      { to: "/nearby", label: "Nearby Share", icon: Wifi },
      { to: "/files", label: "Shared With Me", icon: Users, search: { view: "shared" } },
      { to: "/files", label: "Recent", icon: Activity, search: { view: "recent" } },
      { to: "/files", label: "Starred", icon: Star, search: { view: "starred" } },
      { to: "/files", label: "Trash", icon: Trash2, search: { view: "trash" } },
      { to: "/files", label: "File Activity", icon: Activity, search: { view: "activity" } },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { to: "/notepad", label: "Notepad", icon: NotebookPen },
      { to: "/knowledge", label: "Documentation", icon: FileText, search: { category: "documentation" } },
      { to: "/knowledge", label: "Technical Notes", icon: FileText, search: { category: "technical" } },
      { to: "/knowledge", label: "SOPs", icon: FileText, search: { category: "sop" } },
      { to: "/knowledge", label: "Decisions", icon: FileText, search: { category: "decision" } },
    ],
  },
  {
    // Owner and Super Admin only (the merged admin Control Center). The server checks again on every call.
    label: "Infrastructure",
    items: [
      { to: "/infra", label: "Overview", icon: Network, infra: true },
      { to: "/infra/control-plane", label: "Control Plane", icon: Rocket, infra: true },
      { to: "/infra/hosting", label: "Hosting & Deployments", icon: Globe, infra: true },
      { to: "/infra/hosting/cpanel", label: "cPanel Hosting", icon: HardDrive, infra: true },
      { to: "/infra/vercel", label: "Vercel Manager", icon: Server, infra: true },
      { to: "/infra/repositories", label: "GitHub Repositories", icon: Github, infra: true },
      { to: "/infra/media", label: "Cloudinary Media", icon: ImageIcon, infra: true },
      { to: "/infra/ai-tools", label: "AI Tools Hub", icon: Sparkles, infra: true },
      { to: "/infra/google-business", label: "Google Business Profile", icon: Store, infra: true },
      { to: "/infra/agency-os", label: "Agency OS", icon: Briefcase, infra: true },
      { to: "/infra/pinflix", label: "PinFlix Analytics", icon: BarChart3, infra: true },
      { to: "/admin/integrations", label: "Integration Settings", icon: KeyRound, infra: true },
    ],
  },
  {
    label: "Development",
    items: [{ to: "/github", label: "GitHub", icon: Github }],
  },
  {
    label: "Team",
    items: [
      { to: "/team", label: "Members", icon: Users },
      { to: "/team", label: "Departments", icon: Users, search: { tab: "departments" } },
      { to: "/admin/roles", label: "Roles & Permissions", icon: Shield, admin: true },
      { to: "/team", label: "Workload", icon: Activity, search: { tab: "workload" } },
    ],
  },
  {
    label: "Help",
    items: [{ to: "/help", label: "Help & Guide", icon: BookOpen }],
  },
  {
    label: "Administration",
    items: [
      { to: "/admin", label: "General Settings", icon: Settings, admin: true },
      { to: "/admin/users", label: "User Management", icon: Users, admin: true },
      { to: "/admin/storage", label: "Storage", icon: FolderOpen, admin: true },
      { to: "/admin/licenses", label: "Licenses", icon: Shield, admin: true },
      { to: "/admin/backups", label: "Backups", icon: Archive, admin: true },
      { to: "/admin/security", label: "Security & Audit", icon: Shield, admin: true },
      { to: "/admin/health", label: "Server Health", icon: HeartPulse, admin: true },
      { to: "/admin/integrations", label: "Integrations", icon: Github, admin: true },
      { to: "/admin/hosting", label: "Hosting", icon: Server, hosting: true },
      { to: "/admin/roles", label: "Roles & Permissions", icon: Shield, admin: true },
      { to: "/admin/branding", label: "Branding", icon: Palette, admin: true },
    ],
  },
];

const SEARCH_KEYS = ["scope", "status", "view", "kind", "mine", "category", "tab"];

function pickSearch(search: Record<string, unknown>) {
  const picked: Record<string, string> = {};
  for (const key of SEARCH_KEYS) {
    if (typeof search[key] === "string" && search[key]) picked[key] = search[key];
  }
  return picked;
}

export function hrefOf(path: string, search?: Record<string, string>) {
  const query = new URLSearchParams(search ?? {}).toString();
  return query ? `${path}?${query}` : path;
}

export function WorkspaceFrame() {
  const queryClient = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot(), refetchInterval: 10000 });
  const avatar = useQuery({ queryKey: ["avatar"], queryFn: () => getMyAvatar(), staleTime: 5 * 60_000 });
  const hostingAccess = useQuery({ queryKey: ["hosting-me"], queryFn: () => myHostingAccess(), staleTime: 60_000 });
  const hostingLevel = hostingAccess.data?.level ?? "none";
  const infraAccess = useQuery({ queryKey: ["infra-me"], queryFn: () => myInfraAccess(), staleTime: 60_000 });
  const infraAllowed = infraAccess.data?.allowed === true;
  const ui = useUi();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const navRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState<{ top: number; height: number } | null>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // A live meeting fills the whole screen, so the app header and glass panel (which would trap it) step aside.
  const inRoom = pathname.startsWith("/meet/");
  const search = useRouterState({ select: (state) => state.location.search as Record<string, unknown> });
  const data = session.data;
  const router = useRouter();
  const seen = useRef<{ unread: number; chat: number } | null>(null);

  useEffect(() => {
    installSoundUnlock();
    // Ask once, on the first click, so the browser accepts the prompt.
    const ask = () => {
      askNotificationPermission();
      window.removeEventListener("pointerdown", ask);
    };
    window.addEventListener("pointerdown", ask, { once: true });
    return () => window.removeEventListener("pointerdown", ask);
  }, []);

  // Sound + toast when new notifications or chat messages arrive.
  useEffect(() => {
    if (!data?.member || data.member.status !== "active") return;
    const now = { unread: data.unread, chat: data.chatUnread ?? 0 };
    const before = seen.current;
    seen.current = now;
    if (!before) return;
    if (now.chat > before.chat) {
      const n = now.chat - before.chat;
      playSound("message");
      const text = n === 1 ? "New chat message" : `${n} new chat messages`;
      showSystemNotification("PINCODE IT", text, () => void router.navigate({ to: "/chat", search: { scope: undefined } }));
      toast(text, { id: "chat-new", action: { label: "Open", onClick: () => void router.navigate({ to: "/chat", search: { scope: undefined } }) } });
    } else if (now.unread > before.unread) {
      const n = now.unread - before.unread;
      playSound("notify");
      const text = n === 1 ? "You have a new notification" : `You have ${n} new notifications`;
      showSystemNotification("PINCODE IT", text, () => void router.navigate({ to: "/notifications" }));
      toast(text, { id: "notif-new", action: { label: "View", onClick: () => void router.navigate({ to: "/notifications" }) } });
    }
  }, [data?.unread, data?.chatUnread, data?.member, router]);

  // Tell the Android and Windows apps how many chats are unread so they can badge their icon.
  useEffect(() => {
    native.setUnreadCount(data?.chatUnread ?? 0);
  }, [data?.chatUnread]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("header-search")?.focus();
      } else if (!typing && event.key === "c") {
        ui.open("task");
      } else if (!typing && event.key === "p" && data?.member && canManageProjects(data.member.role)) {
        ui.open("project");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ui, data?.member]);

  // The soft highlight under the open page slides to wherever the active link is.
  useLayoutEffect(() => {
    const place = () => {
      const nav = navRef.current;
      const active = nav?.querySelector<HTMLElement>("[data-nav-active]");
      if (!nav || !active) return setIndicator(null);
      const n = nav.getBoundingClientRect();
      const a = active.getBoundingClientRect();
      if (!a.height) return setIndicator(null);
      setIndicator({ top: a.top - n.top + nav.scrollTop, height: a.height });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [pathname, search, openGroups, ui.navCollapsed, ui.navOpen, session.data]);

  if (session.isPending) return <SkeletonPage />;
  if (session.isError || !data?.member) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg p-6 text-center">
        <div>
          <p className="font-semibold">Workspace could not load</p>
          <p className="mt-1 text-sm text-muted">{session.error ? errText(session.error) : "Your account is not active."}</p>
          <Button className="mt-4" onClick={() => void session.refetch()}>Try again</Button>
        </div>
      </div>
    );
  }
  if (data.member.status !== "active") {
    return (
      <main className="grid min-h-screen place-items-center bg-bg px-6 text-center text-ink">
        <div className="max-w-md">
          <h1 className="text-2xl font-semibold">Waiting for approval</h1>
          <p className="mt-2 text-sm text-muted">
            {data.member.name}, your account is {data.member.status}. An administrator needs to activate it before you can see projects.
          </p>
          <div className="mt-4 flex justify-center"><UserButton avatarUrl={avatar.data} /></div>
        </div>
      </main>
    );
  }

  const here = hrefOf(pathname, pickSearch(search));
  const admin = isAdmin(data.member.role);

  return (
    <NearbyProvider>
    <div className="pin-stage min-h-screen bg-bg text-ink">
      {ui.navOpen ? <button className="fixed inset-0 z-[35] bg-black/55 backdrop-blur-[2px] lg:hidden" aria-label="Close menu" onClick={() => ui.setNavOpen(false)} /> : null}
      <aside className={`pin-sidebar fixed inset-y-2 left-2 z-40 flex w-[17rem] max-w-[calc(100vw-1rem)] flex-col transition-transform lg:inset-y-3 lg:left-3 lg:w-64 ${ui.navOpen ? "translate-x-0" : "-translate-x-[110%]"} ${ui.navCollapsed ? "lg:pointer-events-none lg:-translate-x-[110%]" : "lg:translate-x-0"}`}>
        <div className="flex items-center justify-between gap-2 px-4 py-4">
          <Link to="/dashboard" className="min-w-0" onClick={() => ui.setNavOpen(false)}>
            <BrandLockup detail={data.workspaceName && data.workspaceName !== "PINCODE IT" ? data.workspaceName : "Coding Made Simple."} />
          </Link>
          <button className="rounded-full p-2 text-muted lg:hidden" onClick={() => ui.setNavOpen(false)} aria-label="Close navigation"><X className="size-4" /></button>
        </div>
        <button type="button" onClick={() => ui.toggleNavCollapsed()} aria-label="Collapse navigation" className="pin-rail-edge hidden lg:grid"><ChevronLeft className="size-3.5" /></button>
        <nav ref={navRef} className="relative flex-1 space-y-1 overflow-y-auto px-3 pb-3" aria-label="Main">
          {indicator ? <span aria-hidden className="pin-rail-ind" style={{ transform: `translateY(${indicator.top}px)`, height: indicator.height }} /> : null}
          {NAV.map((group) => {
            const items = group.items.filter((item) => (!item.admin || admin) && (!item.hosting || hostingLevel !== "none") && (!item.infra || infraAllowed));
            if (!items.length) return null;
            const hasActive = items.some((item) => {
              const target = hrefOf(item.to, item.search);
              return here === target || (!item.search && pathname.startsWith(`${item.to}/`) && !items.some((other) => hrefOf(other.to, other.search) === here));
            });
            const open = openGroups[group.label] ?? hasActive;
            return (
              <div key={group.label}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenGroups((g) => ({ ...g, [group.label]: !open }))}
                  className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-sm font-semibold transition-colors hover:bg-surface/70 text-ink`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {(() => { const GroupIcon = GROUP_ICON[group.label] ?? FolderOpen; return <GroupIcon className="size-4 shrink-0 text-muted" aria-hidden />; })()}
                    <span className="truncate">{group.label}</span>
                  </span>
                  <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                {open ? (
                  <div className="mt-0.5 mb-2 ml-3 space-y-0.5 border-l border-line pl-2">
                    {items.map((item) => {
                      const target = hrefOf(item.to, item.search);
                      const active = here === target || (!item.search && pathname.startsWith(`${item.to}/`) && !items.some((other) => hrefOf(other.to, other.search) === here));
                      const Icon = item.icon;
                      return (
                        <Link
                          key={target + item.label}
                          to={item.to as "/dashboard"}
                          search={item.search as never}
                          onClick={() => ui.setNavOpen(false)}
                          aria-current={active ? "page" : undefined}
                          data-nav-active={active ? "true" : undefined}
                          className={`relative z-10 flex min-h-10 items-center gap-2 rounded-full px-3 text-sm transition-colors ${active ? "font-semibold text-ink" : "text-ink/85 hover:bg-surface/70"}`}
                        >
                          <Icon className={`size-4 shrink-0 ${active ? "text-accent" : ""}`} />
                          <span className="truncate">{item.label}</span>
                          {item.to === "/notifications" && data.unread > 0 ? <Badge tone="accent">{data.unread}</Badge> : null}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
        <Link to="/profile" onClick={() => ui.setNavOpen(false)} className="pin-rail-user" aria-label="Open my profile">
          <UserAvatar userId={data.member.userId} name={data.member.name} size={36} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{data.member.name}</span>
            <span className="block truncate text-xs text-muted">{ROLE_LABEL[data.member.role] ?? data.member.role}</span>
          </span>
        </Link>
      </aside>
      <div className={ui.navCollapsed ? "lg:pl-0" : "lg:pl-[17.25rem]"}>
        <header className={`pin-header sticky top-0 z-20 flex h-14 items-center gap-2 px-3 md:px-5 ${inRoom ? "hidden" : ""}`}>
          <button className="rounded-full p-2 hover:bg-surface-2 lg:hidden" onClick={() => ui.setNavOpen(true)} aria-label="Open navigation"><Menu className="size-5" /></button>
          <button className="hidden rounded-full p-2 hover:bg-surface-2 lg:inline-flex" onClick={() => ui.toggleNavCollapsed()} aria-label="Collapse navigation"><PanelLeftClose className="size-4" /></button>
          <HeaderSearch />
          <TimerChip running={data.running} onStop={async () => { await stopTimer(); await queryClient.invalidateQueries({ queryKey: ["boot"] }); }} />
          {canWrite(data.member.role) ? <Button variant="outline" className="hidden h-9 sm:inline-flex" onClick={() => ui.open("task")}><Plus className="size-4" /> Task</Button> : null}
          <ThemePopover />
          <NotificationBell unread={data.unread} />
          <UserButton avatarUrl={avatar.data} />
        </header>
        <main className={inRoom ? "" : pathname.startsWith("/chat") ? "pin-chat-shell mx-auto mt-2 mb-2 w-[calc(100%-1rem)] md:mt-3 md:mb-3 md:w-[calc(100%-3rem)]" : "pin-panel mx-auto mt-3 mb-6 w-[calc(100%-1.5rem)] max-w-7xl p-4 pb-24 md:w-[calc(100%-3rem)] md:p-8 md:pb-8"}>
          <Outlet />
          {pathname.startsWith("/chat") || inRoom ? null : (
            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-muted">
              <span className="inline-flex items-center gap-2"><BrandMark className="size-4" /> PINCODE IT · Coding Made Simple.</span>
              <span>Team Workspace</span>
            </footer>
          )}
        </main>
      </div>
      <RevealController />
      <FloatingDock pathname={pathname} chatUnread={data?.chatUnread ?? 0} />
      <TaskDialog />
      <ProjectDialog />
    </div>
    </NearbyProvider>
  );
}

function FloatingDock({ pathname, chatUnread = 0 }: { pathname: string; chatUnread?: number }) {
  const items = [
    { to: "/nearby", label: "Nearby Share", icon: Wifi, badge: 0 },
    { to: "/chat", label: "Team Chat", icon: MessageSquare, badge: chatUnread },
    { to: "/meet", label: "Meetings", icon: Video, badge: 0 },
  ] as const;
  // Chat and meeting rooms have their own controls at the bottom edge.
  if (pathname.startsWith("/chat/") || pathname.startsWith("/meet/")) return null;
  // One frosted pill instead of three loose circles: the open page shows its name, the rest stay icon-only.
  return (
    <nav
      aria-label="Quick actions"
      className="keep-round fixed right-3 bottom-3 z-30 flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1.5 shadow-[0_10px_30px_rgba(16,23,20,0.14)] backdrop-blur-md md:right-6 md:bottom-6"
    >
      {items.map(({ to, label, icon: Icon, badge }) => {
        const active = pathname === to || pathname.startsWith(`${to}/`);
        return (
          <Link
            key={to}
            to={to}
            title={label}
            aria-label={badge > 0 ? `${label}, ${badge} unread` : label}
            aria-current={active ? "page" : undefined}
            className={`keep-round group relative flex h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${active ? "bg-ink px-4 text-bg" : "w-10 text-muted hover:bg-accent-soft hover:text-accent-ink"}`}
          >
            <Icon className="size-[1.15rem] shrink-0" aria-hidden />
            {active ? <span className="hidden whitespace-nowrap sm:inline">{label}</span> : null}
            {badge > 0 ? (
              <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] leading-5 font-bold text-white ring-2 ring-surface">{badge > 9 ? "9+" : badge}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function HeaderSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 md:max-w-md"
      onSubmit={(event) => {
        event.preventDefault();
        void router.navigate({ to: "/search", search: { q: q.trim() } });
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <input
        id="header-search"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        placeholder="Search projects, tasks, files"
        aria-label="Search the workspace"
        className="h-10 w-full rounded-full border border-line bg-surface pr-12 pl-9 text-sm text-ink placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:outline-none"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[10px] text-muted md:block">Ctrl K</kbd>
    </form>
  );
}

function TimerChip({ running, onStop }: { running: { startedAt: string; taskTitle: string; projectName: string } | null; onStop: () => Promise<void> }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  if (!running) return null;
  const elapsed = Math.max(0, Math.round((now - new Date(running.startedAt).getTime()) / 60000));
  return (
    <button className="hidden h-11 items-center gap-2 rounded-full bg-accent-soft px-3 text-xs font-semibold text-accent-ink md:inline-flex" onClick={() => void onStop()}>
      <Timer className="size-3.5" />
      {minutesLabel(elapsed)} · {running.taskTitle || running.projectName || "Timer"} · stop
    </button>
  );
}


function TaskDialog() {
  const ui = useUi();
  const client = useQueryClient();
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }), enabled: ui.dialog === "task" });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers(), enabled: ui.dialog === "task" });
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [kind, setKind] = useState("task");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ui.dialog !== "task") return;
    setProjectId(ui.taskProjectId || projects.data?.[0]?.id || "");
  }, [ui.dialog, ui.taskProjectId, projects.data]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await createTask({ data: { projectId, title, description, status, priority, assigneeId: assigneeId || undefined, dueDate: dueDate || undefined, kind } });
      toast.success("Task created.");
      setTitle("");
      setDescription("");
      ui.close();
      await client.invalidateQueries();
      return created;
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={ui.dialog === "task"} title="New task" onClose={ui.close}>
      <form className="space-y-3" onSubmit={submit}>
        <Field label="Project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)} required>
            <option value="">Select a project</option>
            {(projects.data ?? []).filter((project) => project.status !== "archived").map((project) => (
              <option key={project.id} value={project.id}>{project.code} · {project.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Title"><Input value={title} onChange={(event) => setTitle(event.target.value)} required /></Field>
        <Field label="Description"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type">
            <Select value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="task">Task</option>
              <option value="bug">Bug</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              {TASK_STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={priority} onChange={(event) => setPriority(event.target.value)}>
              {PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Assignee">
            <Select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
              <option value="">Unassigned</option>
              {(members.data ?? []).filter((member) => member.status === "active").map((member) => (
                <option key={member.userId} value={member.userId}>{member.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Due date"><Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></Field>
        </div>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Create task"}</Button>
      </form>
    </Modal>
  );
}

function ProjectDialog() {
  const ui = useUi();
  const client = useQueryClient();
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers(), enabled: ui.dialog === "project" });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("planning");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("Web");
  const [technologies, setTechnologies] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await createProject({ data: { name, description, status, priority, category, technologies, githubRepo, targetDate: targetDate || undefined, memberIds } });
      toast.success("Project created.");
      setName("");
      setDescription("");
      ui.close();
      await client.invalidateQueries();
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={ui.dialog === "project"} title="New project" onClose={ui.close}>
      <form className="space-y-3" onSubmit={submit}>
        <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} required /></Field>
        <Field label="Description"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Status">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              {PROJECT_STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={priority} onChange={(event) => setPriority(event.target.value)}>
              {PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Category"><Input value={category} onChange={(event) => setCategory(event.target.value)} /></Field>
          <Field label="Target date"><Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} /></Field>
        </div>
        <Field label="Technologies"><Input value={technologies} onChange={(event) => setTechnologies(event.target.value)} placeholder="Next.js, Postgres" /></Field>
        <Field label="GitHub repository"><Input value={githubRepo} onChange={(event) => setGithubRepo(event.target.value)} placeholder="owner/name" /></Field>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Team</legend>
          <div className="max-h-32 space-y-1 overflow-auto rounded-md border border-line p-2">
            {(members.data ?? []).filter((member) => member.status === "active").map((member) => (
              <label key={member.userId} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={memberIds.includes(member.userId)}
                  onChange={(event) => setMemberIds((current) => event.target.checked ? [...current, member.userId] : current.filter((id) => id !== member.userId))}
                />
                {member.name} <span className="text-xs text-muted">{ROLE_LABEL[member.role] ?? member.role}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Create project"}</Button>
      </form>
    </Modal>
  );
}

export function GateNote({ children }: { children: ReactNode }) {
  return children;
}
