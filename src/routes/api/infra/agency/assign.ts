import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/assign). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-assign");

export const Route = createFileRoute("/api/infra/agency/assign")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
