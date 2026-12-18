import { useQuery } from "@tanstack/react-query";
import { requestJson } from "@/lib/infra/client-api";
import type { InfraFlags } from "@/server/infra/routes/flags";

/** Server flags for the Infrastructure pages (what the admin app read from env on each page). */
export function useInfraFlags() {
  return useQuery({ queryKey: ["infra-flags"], queryFn: () => requestJson<InfraFlags>("/api/infra/flags"), staleTime: 60_000 });
}
