import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, Navigate } from "@tanstack/react-router";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Bell, BookOpen, ChevronDown, LogOut, Settings, User } from "lucide-react";
import { GROK_PROVIDERS, authEnabled, signIn, signOut } from "./client";
import { hasGateSessionMarker } from "./gate-session-marker";
import { resolveSignInGateState } from "./sign-in-gate";
import { useCurrentUser, useCurrentUserState } from "./use-current-user";

const subscribeToNothing = () => () => {};
const noGateSessionOnServer = () => false;

/**
 * Auth state components — plain wrappers around `useCurrentUserState()`.
 *
 * With auth on, visitors are signed out until they authenticate — in the sandbox
 * live preview too, which does real sign-in. The shared dev user appears only
 * when auth is disabled (`VITE_AUTH_ENABLED=false`, the shipped default).
 * While the session is still resolving, gates that care about signed-out state
 * render nothing so there's no signed-out flash on hard reload.
 */

/** Where `RedirectToSignIn` sends signed-out visitors. Create this route. */
export const SIGN_IN_PATH = "/login";

/** Render children only when a user is present (real session, or the disabled-auth dev user). */
export function SignedIn({ children }: { children: ReactNode }) {
  const { user } = useCurrentUserState();
  return user ? <>{children}</> : null;
}

/**
 * Render children only once we KNOW the visitor is signed out (`isPending` has
 * cleared and there is no user). Hidden while the session is still loading.
 */
export function SignedOut({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  if (isPending || user) return null;
  return <>{children}</>;
}

/**
 * Client-side redirect to the sign-in route (TanStack `<Navigate>` — NOT a full
 * `window.location` reload). A hard navigation re-bootstraps the SPA and re-runs
 * session loading, which feels like a second "Loading…" on /login.
 *
 * Guard routes by waiting out `isPending` first (see `use-current-user`), then
 * render this.
 */
export function RedirectToSignIn({ to = SIGN_IN_PATH }: { to?: string }) {
  return <Navigate to={to} />;
}

export function SignInGate({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { user, isPending } = useCurrentUserState();
  const state = resolveSignInGateState({ isPending, hasUser: user !== null });
  if (state === "pending") return null;
  if (state === "signed_in") return <>{children}</>;
  return <>{fallback ?? <SignInButtons />}</>;
}

export function SignInButtons() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      {GROK_PROVIDERS.map((p) => (
        <button
          key={p.providerId}
          type="button"
          onClick={() => signIn(p.providerId, { callbackURL: "/" })}
          className="w-full cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-ink hover:bg-surface-2"
        >
          Continue with {p.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Minimal signed-in identity chip + sign-out. Restyle freely (see the
 * `design-ui` skill). Sign-out is only shown when auth is enabled (the
 * disabled-auth dev user has nothing to sign out of) and the session is not
 * gate-materialized — behind the gate the next request signs the viewer
 * straight back in, so a sign-out control there is a broken loop.
 */
export function UserButton({ avatarUrl }: { avatarUrl?: string | null } = {}) {
  const user = useCurrentUser();
  // Sign-out can take a moment (and can fail when deployed), so the item
  // shows it is working and cannot be fired twice.
  const [signingOut, setSigningOut] = useState(false);
  const gateSession = useSyncExternalStore(
    subscribeToNothing,
    hasGateSessionMarker,
    noGateSessionOnServer,
  );
  if (!user) return null;
  const label = user.displayName ?? user.primaryEmail ?? "Account";
  const photo = avatarUrl || user.profileImageUrl || undefined;
  const avatar = photo ? (
    <img src={photo} alt="" className="h-8 w-8 rounded-full object-cover" />
  ) : (
    <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-accent-ink">
      <User className="size-4" aria-hidden />
    </span>
  );
  const item = "flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm outline-none data-[highlighted]:bg-surface-2";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label="Account menu"
        className="flex cursor-pointer items-center gap-2 rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-accent md:pr-3"
      >
        {avatar}
        <span className="hidden text-sm font-medium md:inline">{label}</span>
        <ChevronDown className="hidden size-3.5 text-muted md:block" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-2xl border border-line bg-surface p-2 text-ink shadow-xl"
        >
          <div className="flex items-center gap-3 px-3 py-2">
            {avatar}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{label}</p>
              {user.primaryEmail ? <p className="truncate text-xs text-muted">{user.primaryEmail}</p> : null}
            </div>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild>
            <Link to="/profile" className={item}><User className="size-4 text-muted" aria-hidden /> My profile</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link to="/notifications" className={item}><Bell className="size-4 text-muted" aria-hidden /> Notifications</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link to="/settings" className={item}><Settings className="size-4 text-muted" aria-hidden /> Settings</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link to="/help" className={item}><BookOpen className="size-4 text-muted" aria-hidden /> Help and guide</Link>
          </DropdownMenu.Item>
          {authEnabled && !gateSession && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-line" />
              <DropdownMenu.Item
                disabled={signingOut}
                onSelect={(event) => {
                  event.preventDefault();
                  setSigningOut(true);
                  // Success navigates away; on failure re-enable so it can be retried.
                  void signOut().catch(() => setSigningOut(false));
                }}
                className={`${item} text-danger data-[disabled]:cursor-wait data-[disabled]:opacity-60`}
              >
                <LogOut className="size-4" aria-hidden /> {signingOut ? "Signing out…" : "Sign out"}
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
