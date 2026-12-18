import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/pause-project). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-pause-project");

export const Route = createFileRoute("/api/infra/vercel/pause-project")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
