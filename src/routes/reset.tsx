import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Field, Input } from "@/components/ui";
import { errText } from "@/lib/workspace/format";
import { completePasswordReset } from "@/server/fns";

export const Route = createFileRoute("/reset")({
  validateSearch: (search: Record<string, unknown>) => ({ token: typeof search.token === "string" ? search.token : "" }),
  component: ResetPage,
});

function ResetPage() {
  const search = Route.useSearch();
  const [token, setToken] = useState(search.token);
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">Set a new password</h1>
      <p className="mt-2 text-sm text-muted">Use the reset code an administrator gave you. This signs out other sessions for that account.</p>
      {done ? <p className="mt-6 text-sm">Password updated. You can sign in.</p> : (
        <form className="mt-6 space-y-3" onSubmit={async (event) => {
          event.preventDefault();
          try {
            await completePasswordReset({ data: { token, password } });
            setDone(true);
          } catch (error) {
            toast.error(errText(error));
          }
        }}>
          <Field label="Reset code"><Input value={token} onChange={(event) => setToken(event.target.value)} autoComplete="off" /></Field>
          <Field label="New password"><Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} required /></Field>
          <Button type="submit">Update password</Button>
        </form>
      )}
    </main>
  );
}
