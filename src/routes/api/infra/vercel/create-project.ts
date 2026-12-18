import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/create-project). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-create-project");

export const Route = createFileRoute("/api/infra/vercel/create-project")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
