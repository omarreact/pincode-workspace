import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/upload). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-upload");

export const Route = createFileRoute("/api/infra/cpanel/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
