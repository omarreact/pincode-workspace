import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Empty, Input, Modal, Page } from "@/components/ui";
import type { License } from "@/server/licenses.server";
import { errText } from "@/lib/workspace/format";
import { deleteLicense, listLicenses, saveLicense } from "@/server/fns";

const blank = { vendor: "", product: "", plan: "", seats: "", orderRef: "", startsOn: "", endsOn: "", costUsd: "", notes: "" };

function status(l: License) {
  if (!l.endsOn) return { text: "No expiry", cls: "bg-surface-2 text-muted" };
  const days = Math.ceil((new Date(l.endsOn).getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: "Expired", cls: "bg-red-100 text-red-700" };
  if (days <= 30) return { text: `${days}d left`, cls: "bg-amber-100 text-amber-700" };
  return { text: `${days}d left`, cls: "bg-emerald-100 text-emerald-700" };
}

export function LicensesPage() {
  const client = useQueryClient();
  const list = useQuery({ queryKey: ["licenses"], queryFn: () => listLicenses() });
  const [editing, setEditing] = useState<string | null | "new">(null);
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  function open(l?: License) {
    setF(l ? { vendor: l.vendor, product: l.product, plan: l.plan, seats: l.seats?.toString() ?? "", orderRef: l.orderRef, startsOn: l.startsOn ?? "", endsOn: l.endsOn ?? "", costUsd: String(l.costUsd), notes: l.notes } : blank);
    setEditing(l ? l.id : "new");
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await saveLicense({ data: { id: editing && editing !== "new" ? editing : undefined, vendor: f.vendor, product: f.product, plan: f.plan, seats: f.seats ? Number(f.seats) : null, orderRef: f.orderRef, startsOn: f.startsOn || null, endsOn: f.endsOn || null, costUsd: Number(f.costUsd) || 0, notes: f.notes } });
      setEditing(null);
      await client.invalidateQueries({ queryKey: ["licenses"] });
    } catch (err) {
      toast.error(errText(err));
    }
  }
  async function remove(l: License) {
    if (!confirm(`Delete the ${l.product} license record?`)) return;
    try {
      await deleteLicense({ data: { id: l.id } });
      await client.invalidateQueries({ queryKey: ["licenses"] });
    } catch (err) {
      toast.error(errText(err));
    }
  }

  return (
    <Page title="Licenses" lede="Software licenses and subscriptions the team owns. Visible to administrators only." actions={<Button onClick={() => open()}><Plus className="size-4" /> Add license</Button>}>
      {list.isError ? <p className="text-sm text-danger">{errText(list.error)}</p> : null}
      {list.data?.length === 0 ? <Empty title="No licenses yet" body="Add your first software license or subscription." /> : null}
      <ul className="grid gap-3 md:grid-cols-2">
        {list.data?.map((l) => {
          const st = status(l);
          return (
            <li key={l.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted">{l.vendor}</p>
                  <p className="font-semibold">{l.product}</p>
                  {l.plan ? <p className="text-sm text-muted">{l.plan}</p> : null}
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${st.cls}`}>{st.text}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-xs text-muted">Seats</dt><dd>{l.seats ?? "-"}</dd></div>
                <div><dt className="text-xs text-muted">Order</dt><dd>{l.orderRef || "-"}</dd></div>
                <div><dt className="text-xs text-muted">Starts</dt><dd>{l.startsOn ?? "-"}</dd></div>
                <div><dt className="text-xs text-muted">Ends</dt><dd>{l.endsOn ?? "-"}</dd></div>
                <div><dt className="text-xs text-muted">Paid</dt><dd>${l.costUsd.toFixed(2)}</dd></div>
              </dl>
              {l.notes ? <p className="mt-3 text-sm text-muted">{l.notes}</p> : null}
              <div className="mt-3 flex gap-2">
                <Button variant="outline" className="h-8 text-xs" onClick={() => open(l)}><Pencil className="size-3.5" /> Edit</Button>
                <Button variant="outline" className="h-8 text-xs" onClick={() => void remove(l)}><Trash2 className="size-3.5" /> Delete</Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Modal open={editing !== null} title={editing === "new" ? "Add license" : "Edit license"} onClose={() => setEditing(null)}>
        <form className="space-y-3" onSubmit={submit}>
          <Input placeholder="Vendor" value={f.vendor} onChange={set("vendor")} required />
          <Input placeholder="Product" value={f.product} onChange={set("product")} required />
          <Input placeholder="Plan (e.g. 6-month subscription)" value={f.plan} onChange={set("plan")} />
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" min={0} placeholder="Seats" value={f.seats} onChange={set("seats")} />
            <Input placeholder="Order reference" value={f.orderRef} onChange={set("orderRef")} />
            <label className="text-xs text-muted">Starts<Input type="date" value={f.startsOn} onChange={set("startsOn")} /></label>
            <label className="text-xs text-muted">Ends<Input type="date" value={f.endsOn} onChange={set("endsOn")} /></label>
          </div>
          <Input type="number" min={0} step="0.01" placeholder="Amount paid (USD)" value={f.costUsd} onChange={set("costUsd")} />
          <textarea className="w-full rounded-xl border border-line bg-surface-2 p-3 text-sm" rows={3} placeholder="Notes (never put license keys here)" value={f.notes} onChange={set("notes")} />
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save</Button></div>
        </form>
      </Modal>
    </Page>
  );
}
