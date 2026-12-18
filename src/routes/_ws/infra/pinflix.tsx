import { createFileRoute } from "@tanstack/react-router";
import { InfraPinflixPage } from "@/views/infra/pinflix";

export const Route = createFileRoute("/_ws/infra/pinflix")({ component: InfraPinflixPage });
