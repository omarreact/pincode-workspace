import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/files/complete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { handleUploadComplete } = await import("@/server/files-http.server");
          return await handleUploadComplete(request);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upload failed.";
          const status = message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
