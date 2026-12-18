import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/github/create-repo). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/github-create-repo");

export const Route = createFileRoute("/api/infra/github/create-repo")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
