import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/unassign). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-unassign");

export const Route = createFileRoute("/api/infra/agency/unassign")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
