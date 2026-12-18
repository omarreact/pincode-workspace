import { createFileRoute } from "@tanstack/react-router";
import { InfraAiToolsPage } from "@/views/infra/ai-tools";

export const Route = createFileRoute("/_ws/infra/ai-tools")({ component: InfraAiToolsPage });
