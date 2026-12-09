import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Field, Input, SkeletonPage } from "@/components/ui";
import { BrandLockup } from "@/components/brand";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { errText } from "@/lib/workspace/format";
import { boot, completeSetup } from "@/server/fns";

export const Route = createFileRoute("/setup")({ component: SetupPage });

function SetupPage() {
  const { user, isPending } = useCurrentUserState();
  const query = useQuery({ queryKey: ["boot"], queryFn: () => boot(), enabled: Boolean(user) });
  const client = useQueryClient();
  const router = useRouter();
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("Engineering");
  const [workspaceName, setWorkspaceName] = useState("PINCODE IT");
  const [busy, setBusy] = useState(false);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!query.data || seeded) return;
    setName(query.data.suggestedName);
    setWorkspaceName(query.data.workspaceName || "PINCODE IT");
    setSeeded(true);
  }, [query.data, seeded]);

  if (isPending || (user && query.isPending)) return <SkeletonPage />;
  if (!user) return <RedirectToSignIn />;
  if (query.data && !query.data.needsSetup) return <Navigate to="/dashboard" />;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await completeSetup({ data: { name, jobTitle, department, workspaceName } });
      await client.invalidateQueries({ queryKey: ["boot"] });
      toast.success("Workspace is ready.");
      await router.navigate({ to: "/dashboard" });
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pin-auth grid min-h-screen place-items-center px-4 py-10 text-ink">
      <form onSubmit={submit} className="w-full max-w-lg space-y-4 rounded-xl border border-line bg-surface p-6 shadow-card">
        <div>
          <BrandLockup detail="Coding Made Simple." />
          <h1 className="mt-5 text-2xl font-semibold">Set up the workspace</h1>
          <p className="mt-1 text-sm text-muted">This account becomes Super Admin. No default password is created for anyone else.</p>
        </div>
        <Field label="Workspace name">
          <Input value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} required />
        </Field>
        <Field label="Your name">
          <Input value={name} onChange={(event) => setName(event.target.value)} required />
        </Field>
        <Field label="Job title">
          <Input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} placeholder="Engineering lead" />
        </Field>
        <Field label="Department">
          <Input value={department} onChange={(event) => setDepartment(event.target.value)} required />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create workspace"}
        </Button>
      </form>
    </main>
  );
}
