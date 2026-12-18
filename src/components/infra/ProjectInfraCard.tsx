import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Cloud, ExternalLink, Github, Globe, Server } from "lucide-react";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
import { errText, shortStamp } from "@/lib/workspace/format";
import { myInfraAccess, projectInfraStatus, saveProjectInfraLinks } from "@/server/fns";

function stateTone(state: string): "ok" | "danger" | "warn" | "neutral" {
  const s = state.toUpperCase();
  if (s === "READY") return "ok";
  if (s === "ERROR" || s === "CANCELED") return "danger";
  if (s === "BUILDING" || s === "QUEUED" || s === "INITIALIZING") return "warn";
  return "neutral";
}

/**
 * The project's GitHub repo, Vercel project, domain and cPanel hosting, with the live Vercel
 * deploy status. Shown on the project overview to owners and Super Admins only.
 */
export function ProjectInfraCard({ projectId }: { projectId: string }) {
  const client = useQueryClient();
  const access = useQuery({ queryKey: ["infra-me"], queryFn: () => myInfraAccess(), staleTime: 60_000 });
  const allowed = access.data?.allowed === true;
  const status = useQuery({
    queryKey: ["project-infra", projectId],
    queryFn: () => projectInfraStatus({ data: { projectId } }),
    enabled: allowed,
  });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!allowed) return null;

  const links = status.data?.links;
  const deploy = status.data?.deploy;

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await saveProjectInfraLinks({ data: { projectId, ...Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)])) } });
      toast.success("Infrastructure links saved.");
      setEditing(false);
      await client.invalidateQueries({ queryKey: ["project-infra", projectId] });
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3 md:col-span-3" aria-label="Infrastructure">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Infrastructure</h2>
        <div className="flex items-center gap-2">
          {deploy?.kind === "vercel" ? (
            <Badge tone={stateTone(deploy.state)}>Production: {deploy.state.toLowerCase()}</Badge>
          ) : null}
          <Button variant="ghost" onClick={() => setEditing(!editing)}>{editing ? "Cancel" : "Edit links"}</Button>
        </div>
      </div>
      {status.isError ? <p className="text-sm text-danger">{errText(status.error)}</p> : null}
      {links && !editing ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2"><Github className="size-4 shrink-0 text-muted" /><dt className="sr-only">GitHub</dt>
            <dd className="min-w-0 truncate">{links.githubRepo
              ? <Link className="text-accent" to={"/infra/repositories/$repo" as never} params={{ repo: links.githubRepo.split("/").pop() ?? "" } as never}>{links.githubRepo}</Link>
              : <span className="text-muted">No repository (set it in the project form)</span>}</dd></div>
          <div className="flex items-center gap-2"><Cloud className="size-4 shrink-0 text-muted" /><dt className="sr-only">Vercel</dt>
            <dd className="min-w-0 truncate">{links.vercelProjectName || links.vercelProjectId
              ? <Link className="text-accent" to="/infra/vercel">{links.vercelProjectName || links.vercelProjectId}</Link>
              : <span className="text-muted">No Vercel project</span>}</dd></div>
          <div className="flex items-center gap-2"><Globe className="size-4 shrink-0 text-muted" /><dt className="sr-only">Domain</dt>
            <dd className="min-w-0 truncate">{links.domain
              ? <a className="text-accent" href={`https://${links.domain}`} target="_blank" rel="noopener noreferrer">{links.domain}</a>
              : <span className="text-muted">No domain</span>}</dd></div>
          <div className="flex items-center gap-2"><Server className="size-4 shrink-0 text-muted" /><dt className="sr-only">cPanel</dt>
            <dd className="min-w-0 truncate">{links.cpanelAccount
              ? <Link className="text-accent" to="/infra/hosting/cpanel">{links.cpanelAccount}{links.cpanelDocroot ? ` · ${links.cpanelDocroot}` : ""}</Link>
              : <span className="text-muted">No cPanel hosting</span>}</dd></div>
        </dl>
      ) : null}
      {deploy?.kind === "unavailable" ? <p className="text-xs text-muted">Deploy status unavailable: {deploy.message}</p> : null}
      {deploy?.kind === "vercel" && deploy.url ? (
        <p className="text-xs text-muted">Latest production deployment{deploy.createdAt ? ` · ${shortStamp(new Date(deploy.createdAt).toISOString())}` : ""} ·{" "}
          <a className="inline-flex items-center gap-1 text-accent" href={deploy.url} target="_blank" rel="noopener noreferrer">open <ExternalLink className="size-3" /></a></p>
      ) : null}
      {links && editing ? (
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => void save(e)}>
          <Field label="Hosting">
            <Select name="hosting" defaultValue={links.hosting}>
              <option value="vercel">Vercel</option><option value="external">External (cPanel, VPS)</option><option value="hybrid">Both</option>
            </Select>
          </Field>
          <Field label="Vercel project name"><Input name="vercelProjectName" defaultValue={links.vercelProjectName} placeholder="my-site" /></Field>
          <Field label="Vercel project ID (optional)"><Input name="vercelProjectId" defaultValue={links.vercelProjectId} placeholder="prj_…" /></Field>
          <Field label="Domain"><Input name="domain" defaultValue={links.domain} placeholder="example.com" /></Field>
          <Field label="cPanel account"><Input name="cpanelAccount" defaultValue={links.cpanelAccount} /></Field>
          <Field label="cPanel website folder"><Input name="cpanelDocroot" defaultValue={links.cpanelDocroot} placeholder="public_html/site" /></Field>
          <div className="sm:col-span-2"><Button type="submit" disabled={busy}>Save links</Button></div>
        </form>
      ) : null}
    </Card>
  );
}
