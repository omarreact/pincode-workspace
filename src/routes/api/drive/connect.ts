import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/drive/connect")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        try {
          const { requireUserId } = await import("@/lib/auth/verify.server");
          const drive = await import("@/server/drive.server");
          if (!drive.driveConfigured()) return Response.redirect(`${origin}/profile?drive=unconfigured`, 302);
          const userId = await requireUserId();
          return Response.redirect(drive.authUrl(userId, origin), 302);
        } catch {
          return Response.redirect(`${origin}/login`, 302);
        }
      },
    },
  },
});
