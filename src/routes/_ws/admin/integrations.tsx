import { createFileRoute } from "@tanstack/react-router";
import { IntegrationsPage } from "@/views/integrations";

export const Route = createFileRoute("/_ws/admin/integrations")({ component: IntegrationsPage });
