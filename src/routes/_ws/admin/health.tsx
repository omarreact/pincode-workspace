import { createFileRoute } from "@tanstack/react-router";
import { HealthPage } from "@/views/admin";

export const Route = createFileRoute("/_ws/admin/health")({ component: HealthPage });
