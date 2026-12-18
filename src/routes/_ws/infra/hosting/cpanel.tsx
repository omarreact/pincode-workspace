import { createFileRoute } from "@tanstack/react-router";
import { InfraCpanelPage } from "@/views/infra/cpanel";

export const Route = createFileRoute("/_ws/infra/hosting/cpanel")({ component: InfraCpanelPage });
