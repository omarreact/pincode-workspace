import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/deliverables). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-deliverables");

export const Route = createFileRoute("/api/infra/agency/deliverables")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
