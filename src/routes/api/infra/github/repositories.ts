import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/github/repositories). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/github-repositories");

export const Route = createFileRoute("/api/infra/github/repositories")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
