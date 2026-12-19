import { createFileRoute } from "@tanstack/react-router";

// Moved from the admin app at the same path, so callers keep working once admin.pincodeit.com points here.
// Public or machine endpoint: the handler checks the caller itself (see the module header).
const load = () => import("@/server/public-endpoints/webhooks-vercel");

export const Route = createFileRoute("/api/webhooks/vercel")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
