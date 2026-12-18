import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/github/manage-repo). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/github-manage-repo");

export const Route = createFileRoute("/api/infra/github/manage-repo")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
