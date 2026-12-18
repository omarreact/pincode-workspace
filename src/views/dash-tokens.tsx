import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, KeyRound, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
import { errText, shortStamp } from "@/lib/workspace/format";
import { createDashToken, listDashTokens, revokeDashToken } from "@/server/fns";

/** Settings card: create and revoke tokens for the plain HTML/JS dashboard that runs on cPanel. */
export function DashTokensCard() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["dash-tokens"], queryFn: () => listDashTokens() });
  const [name, setName] = useState("");
  const [scope, setScope] = useState("read");
  const [days, setDays] = useState("30");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    try {
      const made = await createDashToken({ data: { name, scope, days: Number(days) } });
      setFresh(made.token);
      setName("");
      await qc.invalidateQueries({ queryKey: ["dash-tokens"] });
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string, label: string) {
    if (!window.confirm(`Revoke the token "${label}"? The dashboard using it stops working right away.`)) return;
    try {
      await revokeDashToken({ data: { id } });
      toast.success("Token revoked");
      await qc.invalidateQueries({ queryKey: ["dash-tokens"] });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied");
    } catch {
      toast.error("Could not copy. Select the token and copy it by hand.");
    }
  }

  const now = Date.now();
  return (
    <Card className="max-w-2xl space-y-4 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink"><KeyRound className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Dashboard tokens</h2>
          <p className="text-sm text-muted">
            For the plain HTML/JavaScript dashboard on your own hosting. Paste a token there once. A read token only looks; a read and write token can also create and change tasks and add comments, with the same permissions as your role. Anyone who has the token can use it, so keep it on your own device and revoke it when you stop using it.
          </p>
        </div>
      </div>

      {fresh ? (
        <div className="space-y-2 rounded-2xl border border-line bg-surface-2 p-4">
          <p className="text-sm font-medium">Copy your token now. It is shown only once.</p>
          <div className="flex gap-2">
            <Input readOnly value={fresh} aria-label="New dashboard token" onFocus={(e) => e.currentTarget.select()} />
            <Button variant="outline" onClick={() => copy(fresh)}><Copy className="size-4" />Copy</Button>
          </div>
          <button type="button" className="text-sm text-muted underline" onClick={() => setFresh(null)}>I have copied it</button>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
        <Field label="Name"><Input value={name} maxLength={60} placeholder="My laptop" onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Access">
          <Select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="read">Read only</option>
            <option value="write">Read and write</option>
          </Select>
        </Field>
        <Field label="Lasts">
          <Select value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
          </Select>
        </Field>
        <Button onClick={create} disabled={busy}>Create token</Button>
      </div>

      <ul className="divide-y divide-line">
        {(list.data ?? []).map((t) => {
          const expired = new Date(t.expiresAt).getTime() <= now;
          const dead = Boolean(t.revokedAt) || expired;
          return (
            <li key={t.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-medium">{t.name}</span>
                <span className="block text-xs text-muted">
                  Made {shortStamp(t.createdAt)} · {t.revokedAt ? "revoked" : expired ? "expired" : `expires ${shortStamp(t.expiresAt)}`} · last used {t.lastUsedAt ? shortStamp(t.lastUsedAt) : "never"}
                </span>
              </span>
              <Badge tone={t.scope === "write" ? "warn" : "neutral"}>{t.scope === "write" ? "Read and write" : "Read only"}</Badge>
              {dead ? <Badge tone="danger">{t.revokedAt ? "Revoked" : "Expired"}</Badge> : (
                <button type="button" className="grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-danger" aria-label={`Revoke ${t.name}`} onClick={() => revoke(t.id, t.name)}>
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          );
        })}
        {list.data && list.data.length === 0 ? <li className="py-3 text-sm text-muted">No tokens yet.</li> : null}
      </ul>
    </Card>
  );
}
