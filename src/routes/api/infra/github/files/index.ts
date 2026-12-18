import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/github/files). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/github-files");

export const Route = createFileRoute("/api/infra/github/files/")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
