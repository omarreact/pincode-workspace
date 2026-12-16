import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card, Empty, Field, Input, Page, Select } from "@/components/ui";
import { errText } from "@/lib/workspace/format";
import { hostingOverview, installWordPress } from "@/server/fns";

type Done = { url: string; docroot: string; dbName: string; dbUser: string; dbPassword: string };

export function HostingPage() {
  const client = useQueryClient();
  const data = useQuery({ queryKey: ["hosting"], queryFn: () => hostingOverview(), retry: false });
  const [label, setLabel] = useState("");
  const [root, setRoot] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  if (data.isPending) return <Page title="Hosting"><div className="h-24 animate-pulse rounded-md bg-surface-2" /></Page>;
  if (data.isError) {
    return (
      <Page title="Hosting" lede="Sub-domains, databases and WordPress on your cPanel account.">
        <Empty title="cPanel is not connected" body={`${errText(data.error)} Open Integrations and save the cPanel host, username and API token, then press Test.`} />
      </Page>
    );
  }
  const h = data.data;
  const domains = h.sites.filter((s) => s.kind !== "sub");
  const rootDomain = root || domains[0]?.domain || "";

  async function install(event: React.FormEvent) {
    event.preventDefault();
    const target = `${label.trim().toLowerCase()}.${rootDomain}`;
    if (!window.confirm(`Install a new WordPress at ${target}? This creates a sub-domain, a database and a database user. Nothing existing is changed.`)) return;
    setBusy(true);
    setDone(null);
    try {
      setDone(await installWordPress({ data: { label, rootDomain } }));
      setLabel("");
      await client.invalidateQueries({ queryKey: ["hosting"] });
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Hosting" lede={`cPanel account ${h.account}${h.diskUsedMb !== null ? ` · ${h.diskUsedMb} MB used${h.diskLimitMb ? ` of ${h.diskLimitMb} MB` : ""}` : ""}`}>
      <Card>
        <h2 className="mb-3 text-lg">Install WordPress on a new sub-domain</h2>
        <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={install}>
          <Field label="Sub-domain name"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="client1" required pattern="[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?" /></Field>
          <Field label="Domain"><Select value={rootDomain} onChange={(e) => setRoot(e.target.value)}>{domains.map((d) => <option key={d.domain} value={d.domain}>{d.domain}</option>)}</Select></Field>
          <Button type="submit" disabled={busy || !label || !rootDomain}>{busy ? "Installing…" : "Install WordPress"}</Button>
        </form>
        <p className="mt-2 text-xs text-muted">Downloads the official WordPress, checks its checksum, creates the database and writes the settings file. You finish the site title and admin account in the browser. It can take up to a minute.</p>
        {done ? (
          <div className="mt-4 rounded-md border border-line bg-surface-2 p-3 text-sm">
            <p className="font-semibold">WordPress files are ready.</p>
            <p className="mt-1"><a className="text-accent" href={`${done.url}wp-admin/install.php`} target="_blank" rel="noreferrer">Open {done.url} to finish setup</a></p>
            <p className="mt-2 text-xs text-muted">Database {done.dbName} · user {done.dbUser} · password {done.dbPassword}. The password is already in the site's settings file and is not shown again.</p>
          </div>
        ) : null}
      </Card>
      <Card className="mt-4">
        <h2 className="mb-2 text-lg">Domains and sub-domains</h2>
        {h.sites.map((s) => (
          <p key={s.domain} className="flex flex-wrap justify-between gap-2 border-t border-line py-2 text-sm first:border-0"><span className="font-medium">{s.domain}</span><span className="text-xs text-muted">{s.kind} · {s.root}</span></p>
        ))}
      </Card>
      <Card className="mt-4">
        <h2 className="mb-2 text-lg">Databases</h2>
        {h.databases.length ? h.databases.map((d) => <p key={d} className="border-t border-line py-1.5 text-sm first:border-0">{d}</p>) : <p className="text-sm text-muted">No databases yet.</p>}
      </Card>
    </Page>
  );
}
