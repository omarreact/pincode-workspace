import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/pinflix/announcements). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/pinflix-announcements");

export const Route = createFileRoute("/api/infra/pinflix/announcements")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
