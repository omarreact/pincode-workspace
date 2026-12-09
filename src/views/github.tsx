import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card, Empty, Field, Input, Page } from "@/components/ui";
import { isAdmin } from "@/lib/workspace/pure";
import { errText, shortStamp } from "@/lib/workspace/format";
import { boot, githubBrowse, saveGithub } from "@/server/fns";

export function GithubPage() {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const [repo, setRepo] = useState("");
  const browse = useQuery({ queryKey: ["github", repo], queryFn: () => githubBrowse({ data: { repo } }) });
  const admin = isAdmin(session.data?.member?.role ?? "");
  const data = browse.data;

  return (
    <Page title="GitHub" lede="Optional. The rest of the workspace keeps working when GitHub is offline or not connected. Tokens stay on the server.">
      {admin ? (
        <Card>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            try {
              await saveGithub({ data: { token: String(form.get("token") ?? ""), webhookSecret: String(form.get("secret") ?? "") } });
              toast.success("GitHub settings stored.");
              await client.invalidateQueries({ queryKey: ["github"] });
              event.currentTarget.reset();
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Field label="Personal access token"><Input name="token" type="password" autoComplete="off" placeholder="Leave blank to keep the current token" /></Field>
            <Field label="Webhook secret"><Input name="secret" type="password" autoComplete="off" placeholder="Used to verify /api/github/webhook" /></Field>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button type="button" variant="ghost" onClick={async () => { await saveGithub({ data: { clearToken: true } }); await client.invalidateQueries({ queryKey: ["github"] }); }}>Clear token</Button>
            </div>
          </form>
        </Card>
      ) : null}
      {browse.isError ? <Empty title="GitHub request failed" body={errText(browse.error)} /> : null}
      {data ? (
        <>
          <p className="text-sm">{data.connected ? `Connected as ${data.login}` : "Not connected"}{data.webhook ? " · webhook secret set" : ""}</p>
          {data.error ? <p className="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">{data.error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {(data.repos ?? []).map((item) => (
              <button key={item.id} className={`rounded-md border px-3 py-2 text-sm ${repo === item.repo ? "border-accent bg-accent-soft" : "border-line bg-surface"}`} onClick={() => setRepo(item.repo)}>{item.name}<span className="block text-xs text-muted">{item.repo}</span></button>
            ))}
          </div>
          <Field label="Repository"><Input value={repo} onChange={(event) => setRepo(event.target.value)} placeholder="owner/name" /></Field>
          <div className="grid gap-3 lg:grid-cols-2">
            <RepoList title="Branches" rows={(data.branches ?? []).map((name) => ({ id: name, title: name, meta: "" }))} />
            <RepoList title="Commits" rows={(data.commits ?? []).map((item) => ({ id: item.id, title: item.title, meta: item.by, href: item.url }))} />
            <RepoList title="Pull requests" rows={(data.pulls ?? []).map((item) => ({ id: item.id, title: item.title, meta: item.state, href: item.url }))} />
            <RepoList title="Issues" rows={(data.issues ?? []).map((item) => ({ id: item.id, title: item.title, meta: item.state, href: item.url }))} />
            <RepoList title="Releases" rows={(data.releases ?? []).map((item) => ({ id: item.id, title: item.title, meta: item.state, href: item.url }))} />
            <Card>
              <h2 className="text-sm font-semibold">Stored webhook events</h2>
              {(data.events ?? []).length === 0 ? <p className="mt-2 text-sm text-muted">None yet.</p> : data.events.map((event) => (
                <p key={event.id} className="mt-2 text-sm">{event.event} · {event.repo} · {event.summary} <span className="text-xs text-muted">{shortStamp(event.createdAt)}</span></p>
              ))}
            </Card>
          </div>
        </>
      ) : <div className="h-24 animate-pulse rounded-md bg-surface-2" />}
    </Page>
  );
}

function RepoList({ title, rows }: { title: string; rows: { id: string; title: string; meta: string; href?: string }[] }) {
  return (
    <Card>
      <h2 className="text-sm font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing loaded.</p> : rows.map((row) => (
        <p key={row.id} className="mt-2 text-sm">{row.href ? <a className="text-accent" href={row.href} target="_blank" rel="noreferrer">{row.title}</a> : row.title} <span className="text-xs text-muted">{row.meta}</span></p>
      ))}
    </Card>
  );
}
