import { createFileRoute } from "@tanstack/react-router";
import { InfraControlPlanePage } from "@/views/infra/control-plane";

export const Route = createFileRoute("/_ws/infra/control-plane")({ component: InfraControlPlanePage });
