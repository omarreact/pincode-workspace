import { verifyDomainSchema } from "@/server/infra/control-plane/schemas";
import { mutate } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

export async function POST(request: Request) {
  return mutate(request, verifyDomainSchema, async (data) => {
    const result = await vercelRequest<{ verified: boolean; name: string }>(
      "/v9/projects/" + encodeURIComponent(data.projectId) + "/domains/" + encodeURIComponent(data.domain) + "/verify",
      { method: "POST" },
    );
    return { domain: result.name, verified: result.verified };
  });
}
