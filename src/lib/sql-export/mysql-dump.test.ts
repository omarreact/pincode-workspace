import test from "node:test";
import assert from "node:assert/strict";
import {
  createTableSql,
  exportColumn,
  exportTable,
  exportedColumns,
  insertStatements,
  mysqlString,
  mysqlType,
  mysqlValue,
  selectSql,
  type PgColumn,
  type PgTable,
} from "./mysql-dump.ts";

const col = (name: string, dataType = "text", nullable = true): PgColumn => ({ name, dataType, nullable });

test("secret tables are never exported", () => {
  for (const name of ["session", "verification", "twoFactor", "integrations", "dashboard_tokens", "password_resets", "drive_accounts", "upload_chunks"]) {
    assert.equal(exportTable(name), false, name);
  }
  for (const name of ["user", "members", "projects", "tasks", "messages", "activity"]) assert.equal(exportTable(name), true, name);
  assert.equal(exportTable("bad-name"), false);
  assert.equal(exportTable("x; drop table y"), false);
});

test("secret columns and byte columns are dropped, ordinary ones kept", () => {
  for (const name of ["password", "accessToken", "refreshToken", "idToken", "token", "github_token", "github_webhook_secret", "token_hash", "refresh_token_enc", "value_enc", "backupCodes", "code"]) {
    assert.equal(exportColumn(col(name)), false, name);
  }
  assert.equal(exportColumn(col("data", "bytea")), false);
  for (const name of ["id", "email", "name", "created_at", "content", "status"]) assert.equal(exportColumn(col(name)), true, name);
});

test("the account table keeps who signed in with what, not the credentials", () => {
  const account: PgTable = {
    name: "account",
    primaryKey: ["id"],
    columns: [col("id", "text", false), col("accountId"), col("providerId"), col("userId"), col("accessToken"), col("refreshToken"), col("idToken"), col("password"), col("scope")],
  };
  assert.deepEqual(exportedColumns(account).map((c) => c.name), ["id", "accountId", "providerId", "userId", "scope"]);
});

test("PostgreSQL types map to MariaDB types; key text columns get a bounded length", () => {
  assert.equal(mysqlType(col("a", "integer"), false), "INT");
  assert.equal(mysqlType(col("a", "bigint"), false), "BIGINT");
  assert.equal(mysqlType(col("a", "boolean"), false), "TINYINT(1)");
  assert.equal(mysqlType({ ...col("a", "numeric"), numericPrecision: 12, numericScale: 2 }, false), "DECIMAL(12,2)");
  assert.equal(mysqlType(col("a", "numeric"), false), "DECIMAL(65,15)");
  assert.equal(mysqlType(col("a", "timestamp with time zone"), false), "DATETIME(6)");
  assert.equal(mysqlType(col("a", "date"), false), "DATE");
  assert.equal(mysqlType(col("a", "jsonb"), false), "LONGTEXT");
  assert.equal(mysqlType(col("a", "text"), false), "LONGTEXT");
  assert.equal(mysqlType(col("a", "text"), true), "VARCHAR(255)");
});

test("string escaping keeps every statement on one line and cannot break out of the quotes", () => {
  assert.equal(mysqlString("it's"), "'it\\'s'");
  assert.equal(mysqlString("a\\b"), "'a\\\\b'");
  assert.equal(mysqlString("line1\nline2\r\n"), "'line1\\nline2\\r\\n'");
  assert.equal(mysqlString("nul\0end\x1a"), "'nul\\0end\\Z'");
  assert.equal(mysqlString("\\'); DROP TABLE user; --"), "'\\\\\\'); DROP TABLE user; --'");
  assert.equal(mysqlString("বাংলা 😀"), "'বাংলা 😀'");
  assert.equal(mysqlValue(null), "NULL");
  assert.equal(mysqlValue(true), "1");
  assert.equal(mysqlValue(false), "0");
  assert.equal(mysqlValue(Number.NaN), "NULL");
});

test("CREATE TABLE and INSERT statements", () => {
  const table: PgTable = { name: "tasks", primaryKey: ["id"], columns: [col("id", "text", false), col("title", "text", false), col("done", "boolean")] };
  assert.equal(
    createTableSql(table, table.columns),
    "CREATE TABLE `tasks` (`id` VARCHAR(255) NOT NULL, `title` LONGTEXT NOT NULL, `done` TINYINT(1) NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",
  );
  const rows = [{ id: "t1", title: "A\nB", done: true }, { id: "t2", title: "C", done: null }];
  assert.deepEqual(insertStatements("tasks", table.columns, rows), [
    "INSERT INTO `tasks` (`id`, `title`, `done`) VALUES ('t1', 'A\\nB', 1), ('t2', 'C', NULL);",
  ]);
  for (const line of insertStatements("tasks", table.columns, rows)) assert.ok(!line.includes("\n"));
});

test("large tables are split into several INSERT statements", () => {
  const columns = [col("id", "text", false)];
  const rows = Array.from({ length: 1201 }, (_, i) => ({ id: "r" + i }));
  assert.equal(insertStatements("t", columns, rows, 500).length, 3);
  const big = [{ id: "x".repeat(600) }, { id: "y".repeat(600) }];
  assert.equal(insertStatements("t", columns, big, 500, 1000).length, 2);
});

test("SELECT reads timestamps in UTC as text, booleans as booleans, ordered by key", () => {
  const table: PgTable = { name: "tasks", primaryKey: ["id"], columns: [col("id"), col("due", "timestamp with time zone"), col("done", "boolean"), col("tags", "ARRAY")] };
  assert.equal(
    selectSql(table, table.columns, 1000, 2000),
    `select "id"::text as "id", to_char("due" at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') as "due", "done" as "done", array_to_json("tags")::text as "tags" from "tasks" order by "id" limit 1000 offset 2000`,
  );
});
