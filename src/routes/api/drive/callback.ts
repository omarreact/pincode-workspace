import { createFileRoute } from "@tanstack/react-router";

const go = (to: string) => new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });

export const Route = createFileRoute("/api/drive/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const origin = url.origin;
        const back = (q: string) => go(`${origin}/profile?${q}`);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (url.searchParams.get("error") || !code || !state) return back("drive=denied");
        try {
          const drive = await import("@/server/drive.server");
          await drive.loadDriveKeys();
          const { requireUserId } = await import("@/lib/auth/verify.server");
          // The signed state names who started the connection; it must be the signed-in person finishing it.
          if (drive.readState(state) !== (await requireUserId())) return back("drive=error&msg=" + encodeURIComponent("Sign in as the same person who started the connection."));
          await drive.finishConnect(code, state, origin);
          return back("drive=connected");
        } catch (e) {
          return back(`drive=error&msg=${encodeURIComponent(e instanceof Error ? e.message.slice(0, 160) : "failed")}`);
        }
      },
    },
  },
});
