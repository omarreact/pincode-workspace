import { createFileRoute, Navigate, useRouter } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BrandLockup } from "@/components/brand";
import { GithubIcon, GoogleIcon, XIcon } from "@/components/provider-icons";
import { cn } from "@/components/ui";
import { Turnstile, turnstileEnabled, type TurnstileHandle } from "@/components/turnstile";
import { authClient, authEnabled, GROK_PROVIDERS, setTurnstileToken, signIn, signInWithGithub, signInWithGoogle } from "@/lib/auth/client";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { errText } from "@/lib/workspace/format";

export const Route = createFileRoute("/login")({ component: LoginPage });

type Mode = "in" | "up";
const EMAIL_KEY = "pincode.login.email";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Google through your own OAuth client (set VITE_GOOGLE_LOGIN=1 with GOOGLE_CLIENT_ID/SECRET).
const googleDirect = import.meta.env.VITE_GOOGLE_LOGIN === "1";
// The Grok broker's shared client only works on sandbox hosts, so its Google/X buttons
// are shown in dev/preview, or in production once a per-app client is registered.
const brokerLogin = import.meta.env.DEV || import.meta.env.VITE_BROKER_LOGIN === "1";

function providerIcon(idp: string) {
  if (idp === "google") return <GoogleIcon />;
  if (idp === "twitter") return <XIcon />;
  return null;
}

function readStoredEmail(): string {
  try {
    return window.localStorage.getItem(EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}
function storeEmail(value: string | null) {
  try {
    if (value) window.localStorage.setItem(EMAIL_KEY, value);
    else window.localStorage.removeItem(EMAIL_KEY);
  } catch {
    /* storage unavailable — ignore */
  }
}

/** 1–4 score plus a label. Sign-up requires 12+ characters. */
function passwordStrength(pw: string): { score: number; label: string } {
  if (pw.length === 0) return { score: 0, label: "" };
  if (pw.length < 12) return { score: 1, label: `Too short — ${12 - pw.length} more to go` };
  let score = 2;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 16) score++;
  return { score, label: ["", "", "Okay", "Good", "Strong"][score] };
}

function friendlyError(error: { code?: string; message?: string }, mode: Mode): string {
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don’t match. Check them and try again.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists — try signing in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 12 characters for your password.";
    case "PASSWORD_TOO_LONG":
      return "That password is too long (128 characters maximum).";
    case "TOO_MANY_REQUESTS":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "EMAIL_NOT_VERIFIED":
      return "Please verify your email first.";
    default:
      return error.message ?? (mode === "up" ? "Could not create the account." : "Sign-in failed.");
  }
}

function LoginPage() {
  const { user, isPending } = useCurrentUserState();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [capsLock, setCapsLock] = useState(false);
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean; name?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [done, setDone] = useState(false);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = readStoredEmail();
    if (saved) setEmail(saved);
  }, []);

  const emailOk = EMAIL_RE.test(email.trim());
  const pwOk = mode === "in" ? password.length > 0 : password.length >= 12;
  const nameOk = name.trim().length >= 2;
  const strength = useMemo(() => passwordStrength(password), [password]);
  const formValid = emailOk && pwOk && (mode === "in" || nameOk);
  const captchaOk = !turnstileEnabled || captcha !== null;
  const working = busy || provider !== null || done;
  function onCaptcha(token: string | null) {
    setCaptcha(token);
    setTurnstileToken(token);
  }

  if (isPending) {
    return (
      <main className="pin-auth grid min-h-screen place-items-center">
        <div className="pin-rise">
          <BrandLockup detail="Coding Made Simple." />
        </div>
      </main>
    );
  }
  if (user) return <Navigate to="/dashboard" />;
  if (!authEnabled) return <RedirectToSignIn />;

  function fail(message: string) {
    captchaRef.current?.reset();
    setError(message);
    setShake((n) => n + 1);
  }

  function switchMode(next: Mode) {
    if (next === mode || working) return;
    setMode(next);
    setError(null);
    setTouched({});
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setTouched({ email: true, password: true, name: true });
    if (!formValid) {
      fail(!emailOk ? "Enter a valid work email." : !pwOk ? (mode === "in" ? "Enter your password." : "Use at least 12 characters for your password.") : "Enter your name.");
      return;
    }
    setBusy(true);
    try {
      const result =
        mode === "up"
          ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL: "/" })
          : await authClient.signIn.email({ email: email.trim(), password, callbackURL: "/" });
      if (result.error) {
        const rateLimited = (result.error as { status?: number }).status === 429;
        fail(friendlyError(rateLimited ? { code: "TOO_MANY_REQUESTS" } : result.error, mode));
        return;
      }
      if ((result.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
        setNeedCode(true);
        return;
      }
      storeEmail(remember ? email.trim() : null);
      setDone(true);
      await router.invalidate();
      await router.navigate({ to: "/" });
    } catch (err) {
      fail(errText(err));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const value = code.trim();
      const result = useBackup
        ? await authClient.twoFactor.verifyBackupCode({ code: value })
        : await authClient.twoFactor.verifyTotp({ code: value.replace(/\s+/g, ""), trustDevice: false });
      if (result.error) {
        fail(result.error.message ?? "That code did not work. Try again.");
        return;
      }
      storeEmail(remember ? email.trim() : null);
      setDone(true);
      await router.invalidate();
      await router.navigate({ to: "/" });
    } catch (err) {
      fail(errText(err));
    } finally {
      setBusy(false);
    }
  }

  async function social(id: string, run: () => Promise<void>) {
    setError(null);
    setProvider(id);
    try {
      await run();
    } catch (err) {
      const message = errText(err);
      fail(
        id === "github" && /provider|not found|configured/i.test(message)
          ? "GitHub sign-in isn’t switched on for this workspace yet. Ask an administrator."
          : message,
      );
      setProvider(null);
    }
  }

  const fieldClass = (invalid: boolean, valid: boolean) =>
    cn(
      "h-11 w-full rounded-lg border bg-surface pl-10 pr-10 text-sm text-ink outline-none transition-all duration-200",
      "placeholder:text-muted/60 focus:ring-4",
      invalid
        ? "border-danger focus:border-danger focus:ring-danger-soft"
        : valid
          ? "border-accent/60 focus:border-accent focus:ring-accent-soft"
          : "border-line focus:border-accent focus:ring-accent-soft",
    );

  const showEmailErr = touched.email && !emailOk;
  const showPwErr = touched.password && !pwOk;
  const showNameErr = mode === "up" && touched.name && !nameOk;

  return (
    <main className="pin-auth grid min-h-screen place-items-center px-4 py-10 text-ink">
      <div
        ref={cardRef}
        onPointerMove={onPointerMove}
        className="pin-card pin-rise relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8"
      >
        <div className="pin-card-glow" aria-hidden="true" />
        <div className="relative">
          <BrandLockup detail="Coding Made Simple." />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">
            {mode === "in" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {mode === "in" ? "Sign in to the PINCODE IT Team Workspace." : "Join the team workspace in under a minute."}
          </p>

          {/* Segmented mode switch */}
          <div role="tablist" aria-label="Sign in or create account" className="relative mt-5 grid grid-cols-2 rounded-full bg-surface-2 p-1 text-sm font-semibold">
            <span
              aria-hidden="true"
              className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-sm transition-transform duration-300 ease-out"
              style={{ transform: mode === "in" ? "translateX(0)" : "translateX(100%)" }}
            />
            {(["in", "up"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={cn("relative z-10 h-9 cursor-pointer rounded-full transition-colors", mode === m ? "text-ink" : "text-muted hover:text-ink")}
              >
                {m === "in" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          {needCode ? (
            <form className="mt-5 space-y-4" onSubmit={verifyCode} noValidate>
              <div>
                <h2 className="text-base font-semibold">Two-factor check</h2>
                <p className="mt-1 text-sm text-muted">
                  {useBackup ? "Enter one of your backup codes. Each code works once." : "Enter the 6-digit code from your authenticator app."}
                </p>
              </div>
              <input
                autoFocus
                inputMode={useBackup ? "text" : "numeric"}
                autoComplete="one-time-code"
                aria-label={useBackup ? "Backup code" : "6-digit code"}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={useBackup ? "xxxxx-xxxxx" : "123456"}
                className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-center text-lg tracking-widest"
              />
              {error ? (
                <p role="alert" className="flex items-center gap-2 text-sm text-danger"><AlertCircle className="size-4" /> {error}</p>
              ) : null}
              <button type="submit" disabled={busy || code.trim().length < 6} className="pin-btn-primary inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70">
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Verify and sign in
              </button>
              <div className="flex justify-between text-sm">
                <button type="button" className="cursor-pointer text-muted underline" onClick={() => { setUseBackup(!useBackup); setCode(""); setError(null); }}>
                  {useBackup ? "Use authenticator code" : "Use a backup code"}
                </button>
                <button type="button" className="cursor-pointer text-muted underline" onClick={async () => { await authClient.signOut(); setNeedCode(false); setCode(""); setError(null); }}>
                  Start over
                </button>
              </div>
            </form>
          ) : null}
          <form className={cn("mt-5 space-y-4", needCode && "hidden")} onSubmit={submit} noValidate>
            {/* Name field — slides open in create-account mode */}
            <div className={cn("grid transition-all duration-300 ease-out", mode === "up" ? "grid-rows-[1fr] opacity-100" : "-mb-4 grid-rows-[0fr] opacity-0")} aria-hidden={mode !== "up"}>
              <div className="overflow-hidden">
                <label className="block space-y-1 pb-0.5 text-sm">
                  <span className="font-medium">Full name</span>
                  <span className="relative block">
                    <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                      tabIndex={mode === "up" ? 0 : -1}
                      autoComplete="name"
                      placeholder="Your name"
                      className={fieldClass(Boolean(showNameErr), nameOk)}
                    />
                    {nameOk ? <Check className="pin-pop absolute top-1/2 right-3 size-4 -translate-y-1/2 text-accent" /> : null}
                  </span>
                  {showNameErr ? <span className="block text-xs text-danger">Enter your name.</span> : null}
                </label>
              </div>
            </div>

            <label className="block space-y-1 text-sm">
              <span className="font-medium">Work email</span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input
                  ref={emailRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  autoComplete="email"
                  autoFocus
                  placeholder="you@pincodeit.com"
                  className={fieldClass(Boolean(showEmailErr), emailOk)}
                />
                {emailOk ? <Check className="pin-pop absolute top-1/2 right-3 size-4 -translate-y-1/2 text-accent" /> : null}
              </span>
              {showEmailErr ? <span className="block text-xs text-danger">Enter a valid email address.</span> : null}
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-medium">Password</span>
              <span className="relative block">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                  onKeyDown={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                  autoComplete={mode === "up" ? "new-password" : "current-password"}
                  placeholder={mode === "up" ? "At least 12 characters" : "Your password"}
                  className={fieldClass(Boolean(showPwErr), mode === "up" && pwOk)}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  aria-pressed={showPw}
                  className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
              {capsLock ? <span className="pin-pop block text-xs text-warn">Caps Lock is on.</span> : null}
              {showPwErr ? <span className="block text-xs text-danger">{mode === "in" ? "Enter your password." : "Use at least 12 characters."}</span> : null}
              {mode === "up" && password.length > 0 ? (
                <span className="block pt-1" aria-live="polite">
                  <span className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 flex-1 rounded-full transition-colors duration-300",
                          strength.score >= i
                            ? strength.score <= 1
                              ? "bg-danger"
                              : strength.score === 2
                                ? "bg-warn"
                                : "bg-accent"
                            : "bg-line",
                        )}
                      />
                    ))}
                  </span>
                  <span className="mt-1 block text-xs text-muted">{strength.label}</span>
                </span>
              ) : null}
            </label>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-muted select-none">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 cursor-pointer accent-[var(--color-accent)]" />
                Remember my email
              </label>
            </div>

            {error ? (
              <div
                key={shake}
                role="alert"
                className="pin-shake flex items-start gap-2 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <Turnstile ref={captchaRef} onToken={onCaptcha} />

            <button
              type="submit"
              disabled={working || !captchaOk}
              className="pin-btn-primary group relative inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {done ? (
                <>
                  <Check className="pin-pop size-4" /> Opening your workspace…
                </>
              ) : busy ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> {mode === "up" ? "Creating account…" : "Signing in…"}
                </>
              ) : (
                <>
                  {mode === "up" ? "Create account" : "Sign in"}
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />
            or continue with
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <SocialButton
              label="GitHub"
              loading={provider === "github"}
              disabled={working || !captchaOk}
              icon={<GithubIcon />}
              onClick={() => social("github", () => signInWithGithub({ callbackURL: "/", errorCallbackURL: "/login" }))}
            />
            {googleDirect ? (
              <SocialButton
                label="Google"
                loading={provider === "google"}
                disabled={working || !captchaOk}
                icon={<GoogleIcon />}
                onClick={() => social("google", () => signInWithGoogle({ callbackURL: "/", errorCallbackURL: "/login" }))}
              />
            ) : null}
            {(brokerLogin ? GROK_PROVIDERS.filter((p) => !(googleDirect && p.idp === "google")) : []).map((p) => (
              <SocialButton
                key={p.providerId}
                label={p.label}
                loading={provider === p.providerId}
                disabled={working}
                icon={providerIcon(p.idp)}
                onClick={() => social(p.providerId, () => signIn(p.providerId, { callbackURL: "/" }))}
              />
            ))}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-muted">
            The first person to finish setup becomes Super Admin. Later accounts need an invitation or administrator approval.
          </p>
        </div>
      </div>
    </main>
  );
}

function SocialButton({
  label,
  icon,
  loading,
  disabled,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:bg-surface-2 hover:shadow-sm active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      aria-label={`Continue with ${label}`}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}
