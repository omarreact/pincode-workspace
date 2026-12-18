import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/audit). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-audit");

export const Route = createFileRoute("/api/infra/cpanel/audit")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
