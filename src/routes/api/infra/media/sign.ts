import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/media/sign). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/media-sign");

export const Route = createFileRoute("/api/infra/media/sign")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
