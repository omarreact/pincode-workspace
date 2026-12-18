import { db, logActivity, type Row } from "@/server/kit.server";

/**
 * cPanel audit trail, kept in the shared activity log (Postgres) instead of the
 * admin app's Redis list. Writes throw on failure so callers can fail closed:
 * no provider call is made unless the "requested" entry is stored first.
 * Only action names and targets are recorded; never passwords or file bodies.
 */
export type CpanelAuditEvent = { actor: string; action: string; target: string; at: string };

export async function recordCpanel(event: CpanelAuditEvent, stage: "requested" | "provider_accepted" | "unverified") {
  const sql = await db();
  await logActivity(sql, event.actor, "infra.cpanel." + event.action, "cpanel",
    event.target.slice(0, 200), "stage=" + stage + " target=" + event.target);
}

export async function listCpanelAudit() {
  const sql = await db();
  const rows = await sql<Row>`
    select a.user_id, a.action, a.entity_id, a.detail, a.created_at, m.name
    from activity a left join members m on m.user_id = a.user_id
    where a.entity = 'cpanel'
    order by a.created_at desc limit 100`;
  return rows.map(row => ({
    actor: String(row.name || row.user_id || ""),
    action: String(row.action || "").replace(/^infra\.cpanel\./, ""),
    target: String(row.entity_id || ""),
    at: new Date(String(row.created_at)).toISOString(),
    stage: /stage=(\w+)/.exec(String(row.detail || ""))?.[1] || "",
  }));
}

/** Take a named lock for ttlSeconds. Returns false while another holder's lock is live. */
export async function acquireInfraLock(key: string, holder: string, ttlSeconds: number) {
  const sql = await db();
  const rows = await sql<Row>`
    insert into infra_locks (key, holder, expires_at)
    values (${key}, ${holder}, now() + make_interval(secs => ${ttlSeconds}))
    on conflict (key) do update set holder = excluded.holder, expires_at = excluded.expires_at
      where infra_locks.expires_at < now()
    returning key`;
  return rows.length === 1;
}
