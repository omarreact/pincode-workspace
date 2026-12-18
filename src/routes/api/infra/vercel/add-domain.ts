import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/add-domain). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-add-domain");

export const Route = createFileRoute("/api/infra/vercel/add-domain")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
