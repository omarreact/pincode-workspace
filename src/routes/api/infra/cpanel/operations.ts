import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/operations). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-operations");

export const Route = createFileRoute("/api/infra/cpanel/operations")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
