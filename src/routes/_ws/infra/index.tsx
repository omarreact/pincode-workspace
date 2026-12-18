import { createFileRoute } from "@tanstack/react-router";
import { InfraOverviewPage } from "@/views/infra/overview";

export const Route = createFileRoute("/_ws/infra/")({ component: InfraOverviewPage });
