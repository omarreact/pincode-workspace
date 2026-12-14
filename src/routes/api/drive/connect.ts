import { createFileRoute } from "@tanstack/react-router";

const go = (to: string) => new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });

export const Route = createFileRoute("/api/drive/connect")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        try {
          const { requireUserId } = await import("@/lib/auth/verify.server");
          const drive = await import("@/server/drive.server");
          await drive.loadDriveKeys();
          if (!drive.driveConfigured()) return go(`${origin}/profile?drive=unconfigured`);
          const userId = await requireUserId();
          return go(drive.authUrl(userId, origin));
        } catch {
          return go(`${origin}/login`);
        }
      },
    },
  },
});
