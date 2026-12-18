import { createHash } from "node:crypto";
import type { Sql } from "@/lib/db";
import { uid } from "@/lib/workspace/pure";
import {
  END_MARKER,
  createTableSql,
  exportInfoLines,
  exportTable,
  exportedColumns,
  headerLines,
  insertStatements,
  mysqlIdent,
  selectSql,
  type PgColumn,
  type PgTable,
} from "@/lib/sql-export/mysql-dump";
import { db, loadMember, type Row } from "./kit.server";
import { HttpError, authenticate } from "./dash-token.server";

/**
 * GET /api/export/mysql — the whole workspace (minus secrets) as one MySQL/MariaDB SQL file, streamed.
 * Called once a night by deploy/cpanel-sql-copy/copy.php on the cPanel server.
 *
 * Who may call it: off unless SQL_EXPORT_ENABLED=true; then only with a dashboard token (Settings) whose owner is an
 * active Super Admin. Every export is written to the security audit log.
 */

const PAGE = 1000;

export async function loadTables(sql: Sql): Promise<PgTable[]> {
  const cols = await sql.query<Row>(`
    select c.table_name, c.column_name, c.data_type, c.is_nullable, c.numeric_precision, c.numeric_scale
    from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
    order by c.table_name, c.ordinal_position`);
  const keys = await sql.query<Row>(`
    select kcu.table_name, kcu.column_name
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu
      on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema and kcu.table_name = tc.table_name
    where tc.table_schema = 'public' and tc.constraint_type = 'PRIMARY KEY'
    order by kcu.table_name, kcu.ordinal_position`);
  const tables = new Map<string, PgTable>();
  for (const row of cols) {
    const name = String(row.table_name);
    if (!exportTable(name)) continue;
    const table = tables.get(name) ?? { name, columns: [], primaryKey: [] };
    const column: PgColumn = {
      name: String(row.column_name),
      dataType: String(row.data_type),
      nullable: row.is_nullable === "YES",
      numericPrecision: row.numeric_precision == null ? null : Number(row.numeric_precision),
      numericScale: row.numeric_scale == null ? null : Number(row.numeric_scale),
    };
    table.columns.push(column);
    tables.set(name, table);
  }
  for (const row of keys) tables.get(String(row.table_name))?.primaryKey.push(String(row.column_name));
  return [...tables.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Yields the file line by line (each without its newline); the caller adds the end marker. */
export async function* dumpLines(sql: Sql, createdAt: string): AsyncGenerator<string> {
  yield* headerLines(createdAt);
  const counts: Record<string, number> = {};
  for (const table of await loadTables(sql)) {
    const columns = exportedColumns(table);
    if (!columns.length) continue;
    yield "";
    yield `-- table ${table.name}`;
    yield `DROP TABLE IF EXISTS ${mysqlIdent(table.name)};`;
    yield createTableSql(table, columns);
    let offset = 0;
    for (;;) {
      const rows = await sql.query<Row>(selectSql(table, columns, PAGE, offset));
      for (const statement of insertStatements(table.name, columns, rows)) yield statement;
      offset += rows.length;
      if (rows.length < PAGE) break;
    }
    counts[table.name] = offset;
  }
  yield "";
  yield* exportInfoLines(createdAt, counts);
  yield "SET FOREIGN_KEY_CHECKS = 1;";
}

/** Streams `lines`, then the end marker carrying the SHA-256 of everything before it. */
export function streamWithChecksum(lines: AsyncGenerator<string>, onDone?: () => Promise<void>): ReadableStream<Uint8Array> {
  const hash = createHash("sha256");
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const next = await lines.next();
        if (next.done) {
          controller.enqueue(encoder.encode(`${END_MARKER} sha256=${hash.digest("hex")}\n`));
          controller.close();
          await onDone?.().catch(() => undefined);
          return;
        }
        const bytes = encoder.encode(next.value + "\n");
        hash.update(bytes);
        controller.enqueue(bytes);
      } catch (error) {
        // No end marker is written, so the cPanel script rejects the partial file.
        console.error("[sql-export] export failed", error instanceof Error ? error.name : "unknown");
        controller.error(error);
      }
    },
    async cancel() {
      await lines.return(undefined);
    },
  });
}

export async function handleSqlExport(request: Request): Promise<Response> {
  const headers = { "cache-control": "no-store", "x-content-type-options": "nosniff" };
  if (process.env.SQL_EXPORT_ENABLED !== "true") {
    return Response.json({ error: "The SQL export is switched off (SQL_EXPORT_ENABLED)." }, { status: 404, headers });
  }
  try {
    const { userId } = await authenticate(request, "read");
    const sql = await db();
    const member = await loadMember(sql, userId);
    if (!member || member.status !== "active" || member.role !== "super_admin") {
      throw new HttpError(403, "Only an active Super Admin's token can export the database.");
    }
    const createdAt = new Date().toISOString();
    const stream = streamWithChecksum(dumpLines(sql, createdAt), async () => {
      await sql`
        insert into audit_logs (id, user_id, action, detail)
        values (${uid("aud")}, ${userId}, ${"sql_export"}, ${"Downloaded the MySQL copy of the workspace (export " + createdAt + ")"})`;
    });
    const day = createdAt.slice(0, 10);
    return new Response(stream, {
      status: 200,
      headers: {
        ...headers,
        "content-type": "application/sql; charset=utf-8",
        "content-disposition": `attachment; filename="pincode-workspace-${day}.sql"`,
      },
    });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : "Export failed.";
    if (!(error instanceof HttpError)) console.error("[sql-export]", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: message }, { status, headers });
  }
}
