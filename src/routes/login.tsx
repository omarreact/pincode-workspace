import { createFileRoute, Navigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Field, Input } from "@/components/ui";
import { BrandLockup } from "@/components/brand";
import { authClient, authEnabled, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { errText } from "@/lib/workspace/format";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const { user, isPending } = useCurrentUserState();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (isPending) {
    return (
      <main className="pin-auth grid min-h-screen place-items-center">
        <BrandLockup detail="Coding Made Simple." />
      </main>
    );
  }
  if (user) return <Navigate to="/dashboard" />;
  if (!authEnabled) return <RedirectToSignIn />;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const result =
        mode === "up"
          ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL: "/" })
          : await authClient.signIn.email({ email: email.trim(), password, callbackURL: "/" });
      if (result.error) {
        toast.error(result.error.message ?? "Sign-in failed.");
        return;
      }
      await router.invalidate();
      await router.navigate({ to: "/" });
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pin-auth grid min-h-screen place-items-center px-4 py-10 text-ink">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-card">
        <div className="mb-6">
          <BrandLockup detail="Coding Made Simple." />
          <p className="mt-4 text-sm text-muted">Team Workspace. Technology that moves business forward.</p>
        </div>
        <form className="space-y-3" onSubmit={submit}>
          {mode === "up" ? (
            <Field label="Name">
              <Input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" />
            </Field>
          ) : null}
          <Field label="Work email">
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
          </Field>
          <Field label="Password">
            <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete={mode === "up" ? "new-password" : "current-password"} />
          </Field>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Please wait…" : mode === "up" ? "Create account" : "Sign in"}
          </Button>
        </form>
        <button type="button" className="mt-3 text-sm text-accent" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Need an account? Create one" : "Already have an account? Sign in"}
        </button>
        <p className="mt-3 text-xs text-muted">On the office server, new accounts need an invitation. The first person to set up the workspace becomes Super Admin. Google and X are optional.</p>
        <div className="my-5 h-px bg-line" />
        <div className="space-y-2">
          {GROK_PROVIDERS.map((provider) => (
            <Button key={provider.providerId} variant="outline" className="w-full" onClick={() => signIn(provider.providerId, { callbackURL: "/" })}>
              Continue with {provider.label}
            </Button>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">The first person to finish setup becomes Super Admin. Later accounts stay pending until an administrator approves them, unless they were invited.</p>
      </div>
    </main>
  );
}
