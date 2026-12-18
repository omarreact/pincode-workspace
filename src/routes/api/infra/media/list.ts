import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/media/list). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/media-list");

export const Route = createFileRoute("/api/infra/media/list")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
