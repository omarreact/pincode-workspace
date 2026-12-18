import { createFileRoute } from "@tanstack/react-router";
import { InfraRepositoriesPage } from "@/views/infra/repositories";

export const Route = createFileRoute("/_ws/infra/repositories/")({ component: InfraRepositoriesPage });
