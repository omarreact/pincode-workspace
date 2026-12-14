import { db, loadMember, requireActive, str, type Row } from "./kit.server";
import { isAdmin, uid } from "@/lib/workspace/pure";

export type License = {
  id: string; vendor: string; product: string; plan: string; seats: number | null;
  orderRef: string; startsOn: string | null; endsOn: string | null; costUsd: number; notes: string;
};

async function admin(userId: string) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (!isAdmin(me.role)) throw new Error("Only administrators can manage licenses.");
  return sql;
}
const day = (v: unknown) => (v ? new Date(v as string).toISOString().slice(0, 10) : null);
const map = (r: Row): License => ({
  id: str(r, "id"), vendor: str(r, "vendor"), product: str(r, "product"), plan: str(r, "plan"),
  seats: r.seats == null ? null : Number(r.seats), orderRef: str(r, "order_ref"),
  startsOn: day(r.starts_on), endsOn: day(r.ends_on), costUsd: Number(r.cost_usd ?? 0), notes: str(r, "notes"),
});

export async function listLicenses(userId: string): Promise<License[]> {
  const sql = await admin(userId);
  return (await sql<Row>`select * from licenses order by ends_on nulls last, created_at desc`).map(map);
}

export async function saveLicense(userId: string, input: Partial<License> & { vendor: string; product: string }) {
  const sql = await admin(userId);
  const id = input.id || uid("lic");
  const vendor = input.vendor.trim().slice(0, 120);
  const product = input.product.trim().slice(0, 200);
  if (!vendor || !product) throw new Error("Vendor and product are required.");
  await sql`
    insert into licenses (id, vendor, product, plan, seats, order_ref, starts_on, ends_on, cost_usd, notes)
    values (${id}, ${vendor}, ${product}, ${(input.plan ?? "").slice(0, 200)}, ${input.seats ?? null}, ${(input.orderRef ?? "").slice(0, 80)},
            ${input.startsOn || null}, ${input.endsOn || null}, ${Number(input.costUsd) || 0}, ${(input.notes ?? "").slice(0, 2000)})
    on conflict (id) do update set vendor = excluded.vendor, product = excluded.product, plan = excluded.plan, seats = excluded.seats,
      order_ref = excluded.order_ref, starts_on = excluded.starts_on, ends_on = excluded.ends_on, cost_usd = excluded.cost_usd, notes = excluded.notes`;
  return { id };
}

export async function deleteLicense(userId: string, id: string) {
  const sql = await admin(userId);
  await sql`delete from licenses where id = ${id}`;
  return { ok: true };
}
