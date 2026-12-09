import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { SkeletonPage } from "@/components/ui";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { boot } from "@/server/fns";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { user, isPending } = useCurrentUserState();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot(), enabled: Boolean(user) });
  if (isPending || (user && session.isPending)) return <SkeletonPage />;
  if (!user) return <Navigate to="/login" />;
  if (session.data?.needsSetup) return <Navigate to="/setup" />;
  return <Navigate to="/dashboard" />;
}
