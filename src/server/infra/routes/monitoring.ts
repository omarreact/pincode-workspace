import { read } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";
import { productionState, summarise, type MonitoringSummary } from "@/lib/infra/monitoring";

export async function GET(request: Request) {
  return read(request, async (): Promise<MonitoringSummary> => {
    if (!process.env.VERCEL_TOKEN || !process.env.VERCEL_TEAM_ID) {
      return { connected: false, reason: "Add a Vercel token and team ID on Integrations to see live deployment status." };
    }
    const data = await vercelRequest<{ projects?: Array<{ id: string; name: string; targets?: { production?: { readyState?: string } | null } | null; latestDeployments?: Array<{ readyState?: string }> }> }>("/v9/projects", { params: { limit: "100" } });
    return summarise((data.projects ?? []).map(p => ({ id: p.id, name: p.name, state: productionState(p) })));
  });
}
