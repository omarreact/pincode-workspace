import { read } from "@/server/infra/control-plane/api";
import { listCatalogEntries } from "@/server/infra/control-plane/ledger";
export async function GET(request: Request) {
  return read(request, async () => await listCatalogEntries());
}
