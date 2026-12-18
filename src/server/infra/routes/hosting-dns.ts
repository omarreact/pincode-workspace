import { read, ControlPlaneError } from "@/server/infra/control-plane/api";
import { inspectDns } from "@/server/infra/hosting/dns";

export async function GET(request: Request) {
  return read(request, async () => {
    const domain = new URL(request.url).searchParams.get("domain") || "pincodeit.com";
    if (!["pincodeit.com", "admin.pincodeit.com", "landbd.pincodeit.com", "pinflix.pincodeit.com"].includes(domain))
      throw new ControlPlaneError(400, "unsupported_domain", "Select a managed domain");
    return inspectDns(domain);
  });
}
