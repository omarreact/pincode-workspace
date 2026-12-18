import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/notifications). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-notifications");

export const Route = createFileRoute("/api/infra/agency/notifications")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
