import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/verify-domain). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-verify-domain");

export const Route = createFileRoute("/api/infra/vercel/verify-domain")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
