import HostingDashboard from "@/components/infra/hosting/HostingDashboard";
import { authClient } from "@/lib/auth/client";

/** Hosting & Deployments, ported from the admin app's /hosting page. */
export function InfraHostingPage() {
  const session = authClient.useSession();
  return <HostingDashboard login={session.data?.user.name || session.data?.user.email || ""}/>;
}
