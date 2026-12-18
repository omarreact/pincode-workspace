import { read } from "@/server/infra/control-plane/api";
import { getCpanelInventory } from "@/server/infra/cpanel/service";


export async function GET(request: Request) {
  return read(request, getCpanelInventory);
}
