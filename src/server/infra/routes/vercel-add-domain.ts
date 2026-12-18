import { addDomainSchema } from "@/server/infra/control-plane/schemas";
import { mutate } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

export async function POST(request: Request) {
  return mutate(request, addDomainSchema, async (data) => {
    const result = await vercelRequest<{ name: string; verified: boolean; verification?: unknown }>(
      "/v10/projects/" + encodeURIComponent(data.projectId) + "/domains",
      { method: "POST", body: { name: data.domain } },
    );
    return {
      domain: result.name,
      verified: result.verified,
      // Verification challenges are intentionally returned so the owner can configure DNS.
      verification: result.verified ? [] : (result.verification ?? []),
      next: result.verified ? "ready" : "configure_dns_then_verify",
    };
  }, 201);
}
