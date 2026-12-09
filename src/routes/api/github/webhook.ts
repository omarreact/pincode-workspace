import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/github/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleGithubWebhook } = await import("@/server/admin.server");
        return handleGithubWebhook(request);
      },
    },
  },
});
