import { InlineLoader } from "@/components/preloader";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Bell, Briefcase, Calendar, Camera, CheckCircle2, Cloud, Clock, FileText, IdCard, KeyRound, Laptop, Loader2, LogOut, Mail, MapPin, Phone, ShieldCheck, Trash2, User2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/shadcn/avatar";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/shadcn/card";
import { Badge, Button, buttonVariants, Input, Label, Separator, Switch, Textarea } from "@/components/shadcn/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
import { Page } from "@/components/ui";
import { authClient } from "@/lib/auth/client";
import { saveBase64Pdf } from "@/lib/save-pdf";
import { ROLE_LABEL } from "@/lib/workspace/format";
import { getAutoSave, setAutoSave } from "@/lib/drive";
import { driveDisconnect, driveStatus, getMyProfile, updateMyProfile, setGithubPhoto, getMyWelcomeDocs, resendWelcomeEmail, getMyOfficialEmail } from "@/server/fns";

type Profile = Awaited<ReturnType<typeof getMyProfile>>;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
const date = (iso: string | null) => (iso ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(iso)) : "—");
const ago = (iso: string | null) => {
  if (!iso) return "—";
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
};
const hours = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;

/** Crop to a square and shrink so the stored picture stays tiny (about 10 KB). */
async function resizeImage(file: File, size = 192): Promise<string> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error("Choose a PNG, JPEG or WebP picture.");
  if (file.size > 8 * 1024 * 1024) throw new Error("That picture is too large (8 MB max).");
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser cannot process pictures.");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function ProfilePage() {
  const qc = useQueryClient();
  const profile = useQuery({ queryKey: ["profile"], queryFn: () => getMyProfile() });
  const [busyPic, setBusyPic] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [ghName, setGhName] = useState("");
  const [ghOpen, setGhOpen] = useState(false);

  async function fromGithub(e: React.FormEvent) {
    e.preventDefault();
    setBusyPic(true);
    try {
      const next = await setGithubPhoto({ data: { username: ghName } });
      qc.setQueryData(["profile"], next);
      void qc.invalidateQueries({ queryKey: ["boot"] });
      void qc.invalidateQueries({ queryKey: ["avatar"] });
      toast.success("Profile picture set from GitHub");
      setGhOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not use that GitHub picture.");
    } finally {
      setBusyPic(false);
    }
  }

  async function save(input: Parameters<typeof updateMyProfile>[0]["data"], message = "Saved") {
    try {
      const next = await updateMyProfile({ data: input });
      qc.setQueryData(["profile"], next);
      void qc.invalidateQueries({ queryKey: ["boot"] });
      void qc.invalidateQueries({ queryKey: ["avatar"] });
      toast.success(message);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
      return false;
    }
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusyPic(true);
    try {
      await save({ avatarUrl: await resizeImage(file) }, "Profile picture updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not use that picture.");
    } finally {
      setBusyPic(false);
    }
  }

  if (profile.isPending) return <Page title="My profile"><div className="h-64 animate-pulse rounded-xl bg-surface-2" /></Page>;
  if (profile.isError || !profile.data) return <Page title="My profile"><p className="text-sm text-danger">Your profile could not be loaded. Refresh and try again.</p></Page>;
  const p = profile.data;

  return (
    <Page title="My profile" lede="Your personal details and settings. Only you can see and change this page.">
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} />
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-accent/80 via-accent to-info/70 sm:h-32" />
        <div className="px-5 pb-5 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
            <div className="relative -mt-12 w-fit sm:-mt-14">
              <Avatar className="size-24 border-4 border-surface shadow-md sm:size-28">
                {p.avatarUrl ? <AvatarImage src={p.avatarUrl} alt={p.name} /> : null}
                <AvatarFallback className="text-2xl">{initials(p.name)}</AvatarFallback>
              </Avatar>
              <button
                type="button"
                aria-label="Change profile picture"
                onClick={() => fileRef.current?.click()}
                disabled={busyPic}
                className="keep-round absolute right-0 bottom-0 grid size-9 cursor-pointer place-items-center rounded-full border-2 border-surface bg-accent text-accent-fg shadow transition-transform hover:scale-105 disabled:opacity-60"
              >
                {busyPic ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
              </button>
            </div>
            <div className="min-w-0 flex-1 sm:pt-3">
              <h2 className="truncate text-xl font-semibold tracking-tight">{p.name}</h2>
              <p className="truncate text-sm text-muted">{[p.jobTitle, p.department].filter(Boolean).join(" · ") || "Add your job title in Details"}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="default"><ShieldCheck className="size-3" /> {ROLE_LABEL[p.role] ?? p.role}</Badge>
                <Badge variant="success"><CheckCircle2 className="size-3" /> {p.status === "active" ? "Active" : p.status}</Badge>
                <span className="flex items-center gap-1 text-xs text-muted"><Mail className="size-3.5" /> {p.email}</span>
              </div>
            </div>
            <div className="flex flex-col items-start gap-2 sm:mt-3">
              {ghOpen ? (
                <form onSubmit={fromGithub} className="flex items-center gap-2">
                  <Input aria-label="GitHub username" placeholder="GitHub username" value={ghName} onChange={(e) => setGhName(e.target.value)} className="h-9 w-44" autoFocus />
                  <Button type="submit" size="sm" disabled={busyPic || !ghName.trim()}>Use photo</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setGhOpen(false)}>Cancel</Button>
                </form>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setGhOpen(true)}>Use my GitHub photo</Button>
              )}
              {p.avatarUrl ? (
                <Button variant="outline" size="sm" onClick={() => void save({ avatarUrl: null }, "Profile picture removed")}>
                  <Trash2 className="size-4" /> Remove picture
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="overview" className="mt-5">
        <TabsList>
          <TabsTrigger value="overview"><Activity className="size-4" /> Overview</TabsTrigger>
          <TabsTrigger value="details"><User2 className="size-4" /> Details</TabsTrigger>
          <TabsTrigger value="notifications"><Bell className="size-4" /> Notifications</TabsTrigger>
          <TabsTrigger value="security"><KeyRound className="size-4" /> Security</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><div className="space-y-4"><Overview p={p} /><OfficialEmailCard /><DriveCard /><WelcomeDocs /></div></TabsContent>
        <TabsContent value="details"><Details p={p} save={save} /></TabsContent>
        <TabsContent value="notifications"><Notifications p={p} save={save} /></TabsContent>
        <TabsContent value="security">
          <Security />
          {p.role === "super_admin" ? (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Two accounts for the same person?</CardTitle>
                <CardDescription>As Super Admin you can merge a second account into this one: its sign-in methods and data move here and the extra account is removed.</CardDescription>
              </CardHeader>
              <CardContent>
                <Link to="/team/$id" params={{ id: p.userId }} className="inline-flex h-9 items-center rounded-md border border-line px-3 text-sm font-medium hover:bg-surface-2">Open merge tool</Link>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>
      </Tabs>
    </Page>
  );
}

function OfficialEmailCard() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["official-email"], queryFn: () => getMyOfficialEmail({ data: {} }) });
  const [busy, setBusy] = useState(false);
  const d = q.data;
  if (!d || !d.configured) return null;
  async function check() {
    setBusy(true);
    try {
      const next = await getMyOfficialEmail({ data: { refresh: true } });
      qc.setQueryData(["official-email"], next);
      toast.success(next.status === "active" ? "Your official email is active." : "Still waiting for the confirmation link.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not check the status.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Mail className="size-4" /> Official email</CardTitle>
        <CardDescription>Your PINCODE IT address. Mail sent to it is forwarded to your personal inbox.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {d.address ? <p className="font-medium">{d.address}</p> : <p className="text-muted">Not created yet.</p>}
        {d.status === "active" ? <Badge>Active</Badge> : null}
        {d.status === "awaiting_verification" ? (
          <p className="text-muted">One step left: open the confirmation email Cloudflare sent to your personal inbox and click its link. Then press “Check status”.</p>
        ) : null}
      </CardContent>
      <CardFooter>
        <Button variant="outline" onClick={check} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} {d.address ? "Check status" : "Create my address"}</Button>
      </CardFooter>
    </Card>
  );
}

function WelcomeDocs() {
  const [busy, setBusy] = useState<"letter" | "card" | "mail" | null>(null);
  async function get(which: "letter" | "card") {
    setBusy(which);
    try {
      const d = await getMyWelcomeDocs();
      saveBase64Pdf(which === "letter" ? d.letter : d.card, which === "letter" ? "Joining letter.pdf" : `ID card ${d.code}.pdf`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the document.");
    } finally {
      setBusy(null);
    }
  }
  async function mail() {
    setBusy("mail");
    try {
      await resendWelcomeEmail();
      toast.success("Sent to your email address.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send the email.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Joining letter and ID card</CardTitle>
        <CardDescription>Made from your profile. Add your photo first and it appears on the card.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => get("letter")} disabled={busy !== null}>{busy === "letter" ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />} Joining letter (PDF)</Button>
        <Button variant="outline" onClick={() => get("card")} disabled={busy !== null}>{busy === "card" ? <Loader2 className="size-4 animate-spin" /> : <IdCard className="size-4" />} ID card (PDF)</Button>
        <Link to="/welcome" className={buttonVariants({ variant: "outline" })}><IdCard className="size-4" /> Welcome tour</Link>
        <Button variant="ghost" onClick={mail} disabled={busy !== null}>{busy === "mail" ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />} Email them to me</Button>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tracking-tight ${tone ?? ""}`}>{value}</p>
    </Card>
  );
}

function Overview({ p }: { p: Profile }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Open tasks" value={p.stats.open} />
          <Stat label="Completed" value={p.stats.completed} />
          <Stat label="Overdue" value={p.stats.overdue} tone={p.stats.overdue ? "text-danger" : ""} />
          <Stat label="Logged this month" value={hours(p.stats.minutesThisMonth)} />
        </div>
        <Card>
          <CardHeader><CardTitle>Recent activity</CardTitle><CardDescription>Your last actions in the workspace.</CardDescription></CardHeader>
          <CardContent>
            {p.activity.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Nothing yet. Your actions will show up here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {p.activity.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0">{a.detail || a.action}</span>
                    <span className="shrink-0 text-xs text-muted">{ago(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <Card className="h-fit">
        <CardHeader><CardTitle>About</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {p.bio ? <p className="leading-relaxed text-ink/90">{p.bio}</p> : <p className="text-muted">No bio yet. Add one in Details.</p>}
          <Separator />
          <Row icon={<Briefcase className="size-4" />} text={[p.jobTitle, p.department].filter(Boolean).join(" · ") || "—"} />
          <Row icon={<MapPin className="size-4" />} text={p.location || "—"} />
          <Row icon={<Phone className="size-4" />} text={p.phone || "—"} />
          <Row icon={<Clock className="size-4" />} text={p.timezone || "—"} />
          <Row icon={<Calendar className="size-4" />} text={`Joined ${date(p.joinedAt)}`} />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ icon, text }: { icon: React.ReactNode; text: string }) {
  return <div className="flex items-center gap-2.5 text-ink/90"><span className="text-muted">{icon}</span><span className="min-w-0 truncate">{text}</span></div>;
}

function Details({ p, save }: { p: Profile; save: (i: Parameters<typeof updateMyProfile>[0]["data"], m?: string) => Promise<boolean> }) {
  const zones = useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return ["UTC", "Asia/Dhaka"];
    }
  }, []);
  const [f, setF] = useState({ name: p.name, jobTitle: p.jobTitle, department: p.department, phone: p.phone, location: p.location, timezone: p.timezone, bio: p.bio });
  const [saving, setSaving] = useState(false);
  const dirty = (Object.keys(f) as (keyof typeof f)[]).some((k) => f[k] !== p[k]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        await save(f, "Profile saved");
        setSaving(false);
      }}
    >
      <Card>
        <CardHeader><CardTitle>Personal details</CardTitle><CardDescription>Teammates see your name, job title and department. Phone, location and bio are shown to people in your workspace on your profile only.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="pf-name">Full name</Label><Input id="pf-name" value={f.name} onChange={set("name")} required maxLength={80} autoComplete="name" /></div>
          <div className="space-y-2"><Label htmlFor="pf-email">Email</Label><Input id="pf-email" value={p.email} disabled readOnly /></div>
          <div className="space-y-2"><Label htmlFor="pf-job">Job title</Label><Input id="pf-job" value={f.jobTitle} onChange={set("jobTitle")} maxLength={80} placeholder="e.g. Web designer" autoComplete="organization-title" /></div>
          <div className="space-y-2"><Label htmlFor="pf-dept">Department</Label><Input id="pf-dept" value={f.department} onChange={set("department")} maxLength={80} /></div>
          <div className="space-y-2"><Label htmlFor="pf-phone">Phone</Label><Input id="pf-phone" type="tel" value={f.phone} onChange={set("phone")} maxLength={32} placeholder="+880 1XXX-XXXXXX" autoComplete="tel" /></div>
          <div className="space-y-2"><Label htmlFor="pf-loc">Location</Label><Input id="pf-loc" value={f.location} onChange={set("location")} maxLength={80} placeholder="City, country" autoComplete="address-level2" /></div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="pf-tz">Time zone</Label>
            <select id="pf-tz" value={f.timezone} onChange={set("timezone")} className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:outline-none">
              <option value="">Not set</option>
              {zones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
            </select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <div className="flex items-center justify-between"><Label htmlFor="pf-bio">Bio</Label><span className="text-xs text-muted">{f.bio.length}/400</span></div>
            <Textarea id="pf-bio" value={f.bio} onChange={set("bio")} maxLength={400} placeholder="A line or two about what you do." />
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="button" variant="ghost" disabled={!dirty || saving} onClick={() => setF({ name: p.name, jobTitle: p.jobTitle, department: p.department, phone: p.phone, location: p.location, timezone: p.timezone, bio: p.bio })}>Reset</Button>
          <Button type="submit" disabled={!dirty || saving}>{saving ? <Loader2 className="size-4 animate-spin" /> : null} Save changes</Button>
        </CardFooter>
      </Card>
    </form>
  );
}

function Notifications({ p, save }: { p: Profile; save: (i: Parameters<typeof updateMyProfile>[0]["data"], m?: string) => Promise<boolean> }) {
  const items = [
    { key: "notifyTasks", title: "Task updates", body: "When a task is assigned to you, changes status, or is due soon." },
    { key: "notifyMentions", title: "Mentions", body: "When someone @mentions you in chat or a comment." },
    { key: "notifyFiles", title: "File activity", body: "When a file is shared with you or updated." },
  ] as const;
  return (
    <Card>
      <CardHeader><CardTitle>Notifications</CardTitle><CardDescription>Choose what appears in your bell. Changes save instantly.</CardDescription></CardHeader>
      <CardContent className="divide-y divide-line">
        {items.map((i) => (
          <div key={i.key} className="flex items-center justify-between gap-4 py-3.5">
            <div><Label htmlFor={i.key}>{i.title}</Label><p className="mt-1 text-sm text-muted">{i.body}</p></div>
            <Switch id={i.key} checked={p[i.key]} onCheckedChange={(v) => void save({ [i.key]: v }, "Preference saved")} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

type SessionRow = { token: string; userAgent?: string | null; ipAddress?: string | null; createdAt: string | Date; updatedAt?: string | Date };

function deviceName(ua?: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

function TwoFactorCard({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const [password, setPassword] = useState("");
  const [setup, setSetup] = useState<{ qr: string; secret: string; codes: string[] } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shownCodes, setShownCodes] = useState<string[] | null>(null);

  async function refresh() {
    await authClient.getSession({ query: { disableCookieCache: true } });
    void qc.invalidateQueries();
  }

  async function begin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await authClient.twoFactor.enable({ password });
    setBusy(false);
    if (res.error || !res.data) return setError(res.error?.message ?? "Could not start setup. Check your password.");
    const uri = res.data.totpURI;
    const secret = new URL(uri).searchParams.get("secret") ?? "";
    const QR = await import("qrcode");
    setSetup({ qr: await QR.toDataURL(uri, { margin: 1, width: 192 }), secret, codes: res.data.backupCodes });
    setPassword("");
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s+/g, "") });
    setBusy(false);
    if (res.error) return setError(res.error.message ?? "That code did not match. Try the next one.");
    setShownCodes(setup?.codes ?? null);
    setSetup(null); setCode("");
    toast.success("Two-factor sign-in is on.");
    await refresh();
  }

  async function turnOff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await authClient.twoFactor.disable({ password });
    setBusy(false);
    if (res.error) return setError(res.error.message ?? "Could not turn it off. Check your password.");
    setPassword(""); setShownCodes(null);
    toast.success("Two-factor sign-in is off.");
    await refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4" /> Two-factor sign-in {enabled ? <Badge variant="success">On</Badge> : <Badge variant="secondary">Off</Badge>}</CardTitle>
        <CardDescription>Ask for a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password) after your password.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {shownCodes ? (
          <div className="rounded-lg border border-line p-3">
            <p className="text-sm font-medium">Save these backup codes now</p>
            <p className="text-xs text-muted">Each works once if you lose your phone. They are not shown again.</p>
            <div className="mt-2 grid grid-cols-2 gap-1 font-mono text-sm">{shownCodes.map((c) => <span key={c}>{c}</span>)}</div>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setShownCodes(null)}>I saved them</Button>
          </div>
        ) : null}
        {setup ? (
          <form onSubmit={confirm} className="space-y-3">
            <p className="text-sm">Scan this with your authenticator app, then enter the code it shows.</p>
            <img src={setup.qr} alt="Two-factor setup QR code" width={192} height={192} className="rounded-lg border border-line bg-white" />
            <p className="break-all text-xs text-muted">Can't scan? Enter this key: <span className="font-mono">{setup.secret}</span></p>
            <Input inputMode="numeric" autoComplete="one-time-code" placeholder="123456" aria-label="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} />
            <div className="flex gap-2">
              <Button type="submit" disabled={busy || code.trim().length < 6}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} Verify and turn on</Button>
              <Button type="button" variant="outline" onClick={() => { setSetup(null); setCode(""); }}>Cancel</Button>
            </div>
          </form>
        ) : (
          <form onSubmit={enabled ? turnOff : begin} className="space-y-3">
            <Label htmlFor="tf-pw">{enabled ? "Password to turn it off" : "Password to start setup"}</Label>
            <Input id="tf-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="submit" variant={enabled ? "outline" : "default"} disabled={busy || !password}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} {enabled ? "Turn off" : "Set up"}</Button>
          </form>
        )}
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      </CardContent>
    </Card>
  );
}

function Security() {
  const session = authClient.useSession();
  const currentToken = (session.data?.session as { token?: string } | undefined)?.token;
  const accounts = useQuery({ queryKey: ["auth-accounts"], queryFn: async () => (await authClient.listAccounts()).data ?? [] });
  const sessions = useQuery({ queryKey: ["auth-sessions"], queryFn: async () => ((await authClient.listSessions()).data ?? []) as SessionRow[] });
  const qc = useQueryClient();
  const hasPassword = (accounts.data ?? []).some((a) => a.providerId === "credential");
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setError(null), [cur, next, again]);

  async function change(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 12) return setError("Use at least 12 characters.");
    if (next !== again) return setError("The new passwords do not match.");
    if (next === cur) return setError("Choose a password different from the current one.");
    setBusy(true);
    const res = await authClient.changePassword({ currentPassword: cur, newPassword: next, revokeOtherSessions: true });
    setBusy(false);
    if (res.error) return setError(res.error.message ?? "Could not change the password.");
    setCur(""); setNext(""); setAgain("");
    toast.success("Password changed. Other devices were signed out.");
    void qc.invalidateQueries({ queryKey: ["auth-sessions"] });
  }

  const providers = (accounts.data ?? []).map((a) => (a.providerId === "credential" ? "Email & password" : a.providerId.replace(/^./, (c) => c.toUpperCase())));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="h-fit">
        <CardHeader><CardTitle>Password</CardTitle><CardDescription>{hasPassword ? "Use at least 12 characters. Changing it signs out your other devices." : "You sign in with a connected account, so there is no password to change."}</CardDescription></CardHeader>
        {hasPassword ? (
          <form onSubmit={change}>
            <CardContent className="space-y-4">
              <div className="space-y-2"><Label htmlFor="pw-cur">Current password</Label><Input id="pw-cur" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required /></div>
              <div className="space-y-2"><Label htmlFor="pw-new">New password</Label><Input id="pw-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} minLength={12} maxLength={128} required /></div>
              <div className="space-y-2"><Label htmlFor="pw-again">Confirm new password</Label><Input id="pw-again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required /></div>
              {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
            </CardContent>
            <CardFooter className="justify-end"><Button type="submit" disabled={busy || !cur || !next || !again}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} Update password</Button></CardFooter>
          </form>
        ) : null}
      </Card>

      <div className="space-y-4">
        {hasPassword ? <TwoFactorCard enabled={Boolean((session.data?.user as { twoFactorEnabled?: boolean } | undefined)?.twoFactorEnabled)} /> : null}
        <Card>
          <CardHeader><CardTitle>Sign-in methods</CardTitle><CardDescription>How you can get into your account.</CardDescription></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {accounts.isPending ? <InlineLoader className="!w-auto !py-1" /> : providers.length ? providers.map((n) => <Badge key={n} variant="secondary">{n}</Badge>) : <span className="text-sm text-muted">None found.</span>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Active sessions</CardTitle><CardDescription>Devices currently signed in to your account.</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {(sessions.data ?? []).map((s) => (
              <div key={s.token} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Laptop className="size-5 shrink-0 text-muted" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{deviceName(s.userAgent)} {s.token === currentToken ? <Badge variant="success" className="ml-1">This device</Badge> : null}</p>
                    <p className="truncate text-xs text-muted">Signed in {date(String(s.createdAt))}</p>
                  </div>
                </div>
                {s.token !== currentToken ? (
                  <Button size="sm" variant="outline" onClick={async () => { await authClient.revokeSession({ token: s.token }); void qc.invalidateQueries({ queryKey: ["auth-sessions"] }); toast.success("Device signed out"); }}>Sign out</Button>
                ) : null}
              </div>
            ))}
          </CardContent>
          {(sessions.data?.length ?? 0) > 1 ? (
            <CardFooter className="justify-end">
              <Button variant="outline" size="sm" onClick={async () => { await authClient.revokeOtherSessions(); void qc.invalidateQueries({ queryKey: ["auth-sessions"] }); toast.success("Signed out of all other devices"); }}><LogOut className="size-4" /> Sign out other devices</Button>
            </CardFooter>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

function DriveCard() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["drive-status"], queryFn: () => driveStatus() });
  const [auto, setAuto] = useState(getAutoSave());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const state = p.get("drive");
    if (!state) return;
    if (state === "connected") toast.success("Google Drive connected.");
    else if (state === "denied") toast.error("Google Drive was not connected.");
    else if (state === "unconfigured") toast.error("Google Drive is not set up on this server yet.");
    else toast.error(p.get("msg") || "Could not connect Google Drive.");
    void qc.invalidateQueries({ queryKey: ["drive-status"] });
    window.history.replaceState(null, "", window.location.pathname);
  }, [qc]);
  const d = q.data;
  if (!d) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Cloud className="size-4" /> Google Drive</CardTitle>
        <CardDescription>Save files to your own Google Drive and get a share link. The workspace only sees the PINCODE Workspace folder it creates, never the rest of your Drive.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {d.connected ? (
          <>
            <p className="font-medium">{d.email ? `Connected as ${d.email}` : "Connected"}</p>
            <label className="flex items-center gap-3">
              <Switch checked={auto} onCheckedChange={(on) => { setAuto(on); setAutoSave(on); }} />
              <span>Automatically save files I receive on Nearby share to <b>PINCODE Workspace / Received files</b> (this browser)</span>
            </label>
          </>
        ) : d.configured ? (
          <p className="text-muted">Not connected. Press Connect and choose your Google account.</p>
        ) : (
          <p className="text-muted">An administrator still needs to turn on Google Drive for this workspace.</p>
        )}
      </CardContent>
      <CardFooter className="gap-2">
        {d.connected ? (
          <Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { await driveDisconnect(); await qc.invalidateQueries({ queryKey: ["drive-status"] }); toast.success("Google Drive disconnected."); } finally { setBusy(false); } }}>Disconnect</Button>
        ) : d.configured ? (
          <a className={buttonVariants({ variant: "default" })} href="/api/drive/connect">Connect Google Drive</a>
        ) : null}
      </CardFooter>
    </Card>
  );
}
