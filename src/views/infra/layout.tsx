import { useQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { Network } from "lucide-react";
import { Empty, PageSkeleton } from "@/components/ui";
import { myInfraAccess } from "@/server/fns";

/**
 * Infrastructure area (the merged admin Control Center). Only the owner and Super Admins see it.
 * This check only hides the screens; every /api/infra route checks the caller again on the server.
 */
export function InfraLayout() {
  const access = useQuery({ queryKey: ["infra-me"], queryFn: () => myInfraAccess(), staleTime: 60_000 });
  if (access.isPending) return <PageSkeleton />;
  if (!access.data?.allowed) {
    return <Empty icon={Network} title="Infrastructure is not available" body="Only the workspace owner and Super Admins can open the Infrastructure area." />;
  }
  return (
    <div className="infra min-w-0">
      <Outlet />
    </div>
  );
}
