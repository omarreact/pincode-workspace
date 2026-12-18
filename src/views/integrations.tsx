import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Input, Page } from "@/components/ui";
import { CUSTOM_KEY_RE, INTEGRATIONS } from "@/lib/workspace/integrations";
import { errText, shortStamp } from "@/lib/workspace/format";
import { clearIntegrationKey, infraConfigurationStatus, integrationStatus, saveIntegrationKey, testIntegration } from "@/server/fns";

export function IntegrationsPage() {
  const client = useQueryClient();
  const status = useQuery({ queryKey: ["integrations"], queryFn: () => integrationStatus() });
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [customName, setCustomName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = () => client.invalidateQueries({ queryKey: ["integrations"] });

  async function save(provider: string, key: string) {
    setBusy(key);
    try {
      await saveIntegrationKey({ data: { provider, key, value } });
      toast.success("Saved. The value is encrypted and will not be shown again.");
      setEditing(null);
      setValue("");
      setCustomName("");
      await refresh();
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(null);
    }
  }
  async function clear(key: string) {
    if (!window.confirm(`Remove the saved ${key}? Features that use it will stop working until it is set again.`)) return;
    try {
      await clearIntegrationKey({ data: { key } });
      await refresh();
    } catch (e) {
      toast.error(errText(e));
    }
  }
  async function test(provider: string) {
    setBusy(`test:${provider}`);
    try {
      const r = await testIntegration({ data: { provider } });
      (r.ok ? toast.success : toast.error)(r.message);
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(null);
    }
  }

  const rows = status.data ?? [];

  return (
    <Page title="Integrations" lede="Keep every provider key in one place. Features read them from here, so adding a feature later does not need a new setup.">
      <p className="flex items-start gap-2 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-ink">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        Keys are encrypted before they are stored and are never shown again. A key set in the Vercel environment takes priority over one saved here.
      </p>
      {status.isError ? <p className="text-sm text-danger">{errText(status.error)}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {INTEGRATIONS.map((p) => {
          const mine = rows.filter((r) => r.provider === p.id || (p.id === "custom" && r.custom));
          return (
            <Card key={p.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold">{p.name}</h2>
                  <p className="text-sm text-muted">{p.note}</p>
                </div>
                {p.testable ? (
                  <Button variant="outline" className="shrink-0" disabled={busy === `test:${p.id}`} onClick={() => void test(p.id)}>
                    {busy === `test:${p.id}` ? <Loader2 className="size-4 animate-spin" /> : "Test"}
                  </Button>
                ) : null}
              </div>
              <ul className="divide-y divide-line">
                {mine.map((r) => (
                  <li key={r.key} className="py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <KeyRound className="size-4 shrink-0 text-muted" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{r.label}</p>
                        <p className="truncate font-mono text-xs text-muted">{r.key}{r.updatedAt ? ` · ${shortStamp(r.updatedAt)}` : ""}</p>
                      </div>
                      <Badge tone={r.source === "missing" ? "neutral" : "accent"}>{r.source === "env" ? "Vercel env" : r.source === "saved" ? "Saved" : "Not set"}</Badge>
                      <Button variant="ghost" onClick={() => { setEditing(editing === r.key ? null : r.key); setValue(""); }}>{r.source === "saved" ? "Replace" : "Set"}</Button>
                      {r.source === "saved" ? <Button variant="ghost" className="text-danger" onClick={() => void clear(r.key)}>Remove</Button> : null}
                    </div>
                    {editing === r.key ? (
                      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void save(p.id, r.key); }}>
                        <Input type="password" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Paste the key" required />
                        <Button type="submit" disabled={busy === r.key}>Save</Button>
                      </form>
                    ) : null}
                  </li>
                ))}
                {mine.length === 0 && p.id !== "custom" ? <li className="py-2 text-sm text-muted">Loading…</li> : null}
              </ul>
              {p.id === "custom" ? (
                <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void save("custom", customName); }}>
                  <Input value={customName} onChange={(e) => setCustomName(e.target.value.toUpperCase())} placeholder="KEY_NAME" pattern={CUSTOM_KEY_RE.source} title="Capital letters, digits and underscores, starting with a letter" required />
                  <Input type="password" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Value" required />
                  <Button type="submit" disabled={busy === customName}>Add key</Button>
                </form>
              ) : null}
            </Card>
          );
        })}
      </div>
      <InfraConfiguration />
    </Page>
  );
}

/**
 * Infrastructure settings presence (ported from the admin app's Integration Settings page).
 * Only owners and Super Admins see it. Names and on/off state only; never a value.
 */
function InfraConfiguration() {
  const config = useQuery({ queryKey: ["infra-configuration"], queryFn: () => infraConfigurationStatus() });
  if (!config.data?.allowed) return null;
  const groups = config.data.groups;
  return (
    <section className="space-y-3" aria-labelledby="infra-config-heading">
      <div>
        <h2 id="infra-config-heading" className="text-lg font-semibold">Infrastructure settings</h2>
        <p className="text-sm text-muted">
          {groups.filter((g) => g.configured).length} of {groups.length} groups supplied. Presence only: use Test above to check that a provider accepts a key.
          Write switches are environment variables; turn them on only after checking the provider.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.id} className="space-y-2 p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{g.name}</h3>
              <Badge tone={g.configured ? "accent" : "neutral"}>{g.configured ? "Supplied" : "Setup needed"}</Badge>
            </div>
            <p className="text-xs text-muted">{g.guidance}</p>
            <ul className="space-y-1">
              {g.variables.map((v) => (
                <li key={v.name} className="flex items-center gap-2 text-xs">
                  <code className="min-w-0 flex-1 truncate">{v.name}</code>
                  <span className={v.configured ? "text-accent-ink" : "text-muted"}>{v.configured ? "Supplied" : "Missing"}</span>
                </li>
              ))}
            </ul>
            {g.flags.map((f) => <p key={f.name} className="text-xs"><code>{f.name}</code>: <strong>{f.enabled ? "On" : "Off"}</strong></p>)}
            {g.issues.map((i) => <p key={i} className="text-xs text-danger">{i}</p>)}
            <a href={g.href} className="inline-block text-xs font-semibold text-accent-ink hover:underline">Open</a>
          </Card>
        ))}
      </div>
    </section>
  );
}
