import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/files/cancel")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { handleUploadCancel } = await import("@/server/files-http.server");
          return await handleUploadCancel(request);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Cancel failed.";
          const status = message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
