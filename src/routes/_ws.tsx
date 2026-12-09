import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { WorkspaceFrame } from "@/components/shell";
import { SkeletonPage } from "@/components/ui";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { boot } from "@/server/fns";

export const Route = createFileRoute("/_ws")({ component: Layout });

function Layout() {
  const { user, isPending } = useCurrentUserState();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot(), enabled: Boolean(user) });
  if (isPending || (user && session.isPending)) return <SkeletonPage />;
  if (!user) return <RedirectToSignIn />;
  if (session.data?.needsSetup) return <Navigate to="/setup" />;
  return <WorkspaceFrame />;
}
