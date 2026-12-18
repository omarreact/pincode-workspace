import { createFileRoute } from "@tanstack/react-router";
import { InfraMediaPage } from "@/views/infra/media";

export const Route = createFileRoute("/_ws/infra/media")({ component: InfraMediaPage });
