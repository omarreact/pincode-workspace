import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/github/files/write). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/github-files-write");

export const Route = createFileRoute("/api/infra/github/files/write")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
