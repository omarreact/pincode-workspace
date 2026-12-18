import CpanelConsole from "@/components/infra/cpanel/CpanelConsole";
import { authClient } from "@/lib/auth/client";

/** cPanel Hosting console, ported from the admin app's /hosting/cpanel page. */
export function InfraCpanelPage() {
  const session = authClient.useSession();
  return <CpanelConsole login={session.data?.user.name || session.data?.user.email || ""}/>;
}
