import { read } from "@/server/infra/control-plane/api";
import { getCpanelAudit } from "@/server/infra/cpanel/service";

export async function GET(request: Request) {
  return read(request, getCpanelAudit);
}
