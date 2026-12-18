import { createFileRoute } from "@tanstack/react-router";

// MySQL/MariaDB copy of the workspace for the nightly cPanel job (docs/CPANEL-SQL-COPY.md).
// Off unless SQL_EXPORT_ENABLED=true; needs a Super Admin's dashboard token. No CORS: not for browsers.
export const Route = createFileRoute("/api/export/mysql")({
  server: {
    handlers: {
      GET: async ({ request }) => (await import("@/server/sql-export.server")).handleSqlExport(request),
    },
  },
});
