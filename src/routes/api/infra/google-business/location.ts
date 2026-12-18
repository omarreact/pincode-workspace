import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/google-business/location). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/google-business-location");

export const Route = createFileRoute("/api/infra/google-business/location")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
