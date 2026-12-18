import { createFileRoute } from "@tanstack/react-router";
import { InfraAgencyOsPage } from "@/views/infra/agency-os";

export const Route = createFileRoute("/_ws/infra/agency-os")({ component: InfraAgencyOsPage });
