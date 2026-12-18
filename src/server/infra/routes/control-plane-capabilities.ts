import { read } from "@/server/infra/control-plane/api";

export async function GET(request: Request) {
  return read(request, async () => {
    const credentials = {
      github: Boolean(process.env.GITHUB_PAT),
      vercel: Boolean(process.env.VERCEL_TOKEN && process.env.VERCEL_TEAM_ID),
      registry: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    };
    const permissions = {
      writesEnabled: process.env.CONTROL_PLANE_WRITES_ENABLED === "true",
      launchEnabled: process.env.CONTROL_PLANE_LAUNCH_ENABLED === "true",
    };
    return { credentials, permissions };
  });
}
