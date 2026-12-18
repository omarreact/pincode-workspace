/**
 * Turn the workspace's PostgreSQL tables into a MySQL/MariaDB-compatible SQL file, for the
 * nightly read-only copy on the cPanel server (see docs/CPANEL-SQL-COPY.md).
 *
 * Pure functions only (no database, no I/O), so they can be unit-tested.
 *
 * File format, relied on by deploy/cpanel-sql-copy/copy.php:
 *  - one SQL statement per line, every statement ends with ";" (newlines inside values are escaped);
 *  - lines starting with "--" are comments;
 *  - the last line is `-- END OF EXPORT sha256=<hex>`, the SHA-256 of every byte before that line.
 */

export const EXPORT_FORMAT = 1;
export const END_MARKER = "-- END OF EXPORT";

/** Whole tables never copied: sign-in secrets, sessions, encrypted keys, short-lived signalling, upload buffers. */
export const EXCLUDED_TABLES = new Set([
  "session",
  "verification",
  "twoFactor",
  "rateLimit",
  "password_resets",
  "integrations",
  "dashboard_tokens",
  "device_tokens",
  "drive_accounts",
  "typing",
  "upload_chunks",
  "upload_sessions",
  "nearby_peers",
  "nearby_signals",
  "meeting_peers",
  "meeting_signals",
  "infra_locks",
  "_migrations",
]);

/** Columns never copied, whatever table they are in: passwords, tokens, secrets, hashes, encrypted values. */
const EXCLUDED_COLUMN = /(password|secret|token|backupcodes|_enc$|_hash$|^hash$|private_?key|^code$)/i;

export type PgColumn = {
  name: string;
  /** information_schema.columns.data_type, e.g. "text", "timestamp with time zone", "ARRAY". */
  dataType: string;
  nullable: boolean;
  numericPrecision?: number | null;
  numericScale?: number | null;
};

export type PgTable = { name: string; columns: PgColumn[]; primaryKey: string[] };

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function isSafeIdentifier(name: string): boolean {
  return IDENT.test(name) && name.length <= 63;
}

export function exportTable(name: string): boolean {
  return isSafeIdentifier(name) && !EXCLUDED_TABLES.has(name);
}

export function exportColumn(column: PgColumn): boolean {
  if (!isSafeIdentifier(column.name)) return false;
  if (EXCLUDED_COLUMN.test(column.name)) return false;
  // File contents stored as bytes are left out: they can be very large and are not useful in phpMyAdmin.
  if (column.dataType === "bytea") return false;
  return true;
}

/** The columns of a table that are copied. A primary key column is never dropped, so rows stay distinct. */
export function exportedColumns(table: PgTable): PgColumn[] {
  return table.columns.filter((c) => table.primaryKey.includes(c.name) ? isSafeIdentifier(c.name) && c.dataType !== "bytea" : exportColumn(c));
}

export function mysqlIdent(name: string): string {
  if (!isSafeIdentifier(name)) throw new Error("Unexpected identifier.");
  return "`" + name + "`";
}

export function mysqlType(column: PgColumn, inPrimaryKey: boolean): string {
  switch (column.dataType) {
    case "smallint":
      return "SMALLINT";
    case "integer":
      return "INT";
    case "bigint":
      return "BIGINT";
    case "boolean":
      return "TINYINT(1)";
    case "real":
      return "FLOAT";
    case "double precision":
      return "DOUBLE";
    case "numeric": {
      const p = column.numericPrecision ?? null;
      const s = column.numericScale ?? null;
      if (p && p <= 65 && s !== null && s <= 30 && s <= p) return `DECIMAL(${p},${s})`;
      return "DECIMAL(65,15)";
    }
    case "uuid":
      return "CHAR(36)";
    case "timestamp with time zone":
    case "timestamp without time zone":
      return "DATETIME(6)";
    case "date":
      return "DATE";
    case "time without time zone":
    case "time with time zone":
      return "TIME(6)";
    case "text":
    case "character varying":
    case "character":
    case "citext":
      // MariaDB cannot index LONGTEXT without a length, so key columns get a bounded type.
      return inPrimaryKey ? "VARCHAR(255)" : "LONGTEXT";
    default:
      // json, jsonb, arrays, enums and anything else arrive as text.
      return inPrimaryKey ? "VARCHAR(255)" : "LONGTEXT";
  }
}

/**
 * PostgreSQL expression that reads a column as text (or boolean), so values look the same on every driver and
 * time zones cannot shift: timestamps with a time zone are written in UTC.
 */
export function selectExpression(column: PgColumn): string {
  const c = `"${column.name}"`;
  switch (column.dataType) {
    case "boolean":
      return c;
    case "timestamp with time zone":
      return `to_char(${c} at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US')`;
    case "timestamp without time zone":
      return `to_char(${c}, 'YYYY-MM-DD HH24:MI:SS.US')`;
    case "ARRAY":
      return `array_to_json(${c})::text`;
    default:
      return `${c}::text`;
  }
}

export function selectSql(table: PgTable, columns: PgColumn[], limit: number, offset: number): string {
  if (!isSafeIdentifier(table.name)) throw new Error("Unexpected identifier.");
  const list = columns.map((c) => `${selectExpression(c)} as "${c.name}"`).join(", ");
  const order = table.primaryKey.length ? ` order by ${table.primaryKey.map((k) => `"${k}"`).join(", ")}` : "";
  return `select ${list} from "${table.name}"${order} limit ${Math.floor(limit)} offset ${Math.floor(offset)}`;
}

/** A MySQL string literal. Backslash-escaped, so the default sql_mode (without NO_BACKSLASH_ESCAPES) is required. */
export function mysqlString(value: string): string {
  let out = "'";
  for (const ch of value) {
    switch (ch) {
      case "\\": out += "\\\\"; break;
      case "'": out += "\\'"; break;
      case "\0": out += "\\0"; break;
      case "\n": out += "\\n"; break;
      case "\r": out += "\\r"; break;
      case "\x1a": out += "\\Z"; break;
      default: out += ch;
    }
  }
  return out + "'";
}

export function mysqlValue(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "bigint") return value.toString();
  return mysqlString(String(value));
}

export function createTableSql(table: PgTable, columns: PgColumn[]): string {
  const defs = columns.map((c) => {
    const key = table.primaryKey.includes(c.name);
    return `${mysqlIdent(c.name)} ${mysqlType(c, key)}${c.nullable && !key ? " NULL" : " NOT NULL"}`;
  });
  const pk = table.primaryKey.filter((k) => columns.some((c) => c.name === k));
  if (pk.length) defs.push(`PRIMARY KEY (${pk.map(mysqlIdent).join(", ")})`);
  return `CREATE TABLE ${mysqlIdent(table.name)} (${defs.join(", ")}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;
}

export function insertSql(table: string, columns: PgColumn[], rows: Record<string, unknown>[]): string {
  const cols = columns.map((c) => mysqlIdent(c.name)).join(", ");
  const values = rows.map((row) => "(" + columns.map((c) => mysqlValue(row[c.name])).join(", ") + ")").join(", ");
  return `INSERT INTO ${mysqlIdent(table)} (${cols}) VALUES ${values};`;
}

/** Split rows into INSERT statements of at most `maxRows` rows and roughly `maxChars` characters. */
export function insertStatements(table: string, columns: PgColumn[], rows: Record<string, unknown>[], maxRows = 500, maxChars = 1_000_000): string[] {
  const out: string[] = [];
  let batch: Record<string, unknown>[] = [];
  let size = 0;
  for (const row of rows) {
    const rowSize = columns.reduce((n, c) => n + mysqlValue(row[c.name]).length + 2, 2);
    if (batch.length && (batch.length >= maxRows || size + rowSize > maxChars)) {
      out.push(insertSql(table, columns, batch));
      batch = [];
      size = 0;
    }
    batch.push(row);
    size += rowSize;
  }
  if (batch.length) out.push(insertSql(table, columns, batch));
  return out;
}

export function headerLines(createdAt: string): string[] {
  return [
    "-- PINCODE IT workspace: read-only copy for MySQL/MariaDB",
    `-- format: ${EXPORT_FORMAT}`,
    `-- created_at: ${createdAt}`,
    "-- Not included: passwords, sign-in sessions and tokens, two-factor secrets, saved integration keys,",
    "-- file contents stored as bytes, and short-lived signalling tables. Edits made here do not reach the workspace.",
    "SET NAMES utf8mb4;",
    // Not strict: an unusual value is stored with a warning instead of stopping the whole copy.
    "SET SESSION sql_mode = 'NO_ENGINE_SUBSTITUTION';",
    "SET SESSION time_zone = '+00:00';",
    "SET FOREIGN_KEY_CHECKS = 0;",
  ];
}

export function exportInfoLines(createdAt: string, counts: Record<string, number>): string[] {
  const info: PgTable = {
    name: "_pincode_export",
    primaryKey: ["table_name"],
    columns: [
      { name: "table_name", dataType: "text", nullable: false },
      { name: "row_count", dataType: "bigint", nullable: false },
      { name: "exported_at", dataType: "timestamp without time zone", nullable: false },
    ],
  };
  const when = createdAt.replace("T", " ").replace("Z", "");
  const rows = Object.entries(counts).map(([table_name, row_count]) => ({ table_name, row_count, exported_at: when }));
  return [
    "DROP TABLE IF EXISTS `_pincode_export`;",
    createTableSql(info, info.columns),
    ...insertStatements("_pincode_export", info.columns, rows),
  ];
}
