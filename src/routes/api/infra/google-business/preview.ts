import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/google-business/preview). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/google-business-preview");

export const Route = createFileRoute("/api/infra/google-business/preview")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
