import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/audit). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-audit");

export const Route = createFileRoute("/api/infra/agency/audit")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
