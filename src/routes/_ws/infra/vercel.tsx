import { createFileRoute } from "@tanstack/react-router";
import { InfraVercelPage } from "@/views/infra/vercel";

export const Route = createFileRoute("/_ws/infra/vercel")({ component: InfraVercelPage });
