import { createFileRoute } from "@tanstack/react-router";
import { InfraLayout } from "@/views/infra/layout";

export const Route = createFileRoute("/_ws/infra")({ component: InfraLayout });
