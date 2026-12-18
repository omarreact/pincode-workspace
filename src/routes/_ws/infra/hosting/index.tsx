import { createFileRoute } from "@tanstack/react-router";
import { InfraHostingPage } from "@/views/infra/hosting";

export const Route = createFileRoute("/_ws/infra/hosting/")({ component: InfraHostingPage });
