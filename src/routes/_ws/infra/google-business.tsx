import { createFileRoute } from "@tanstack/react-router";
import { InfraGoogleBusinessPage } from "@/views/infra/google-business";

export const Route = createFileRoute("/_ws/infra/google-business")({ component: InfraGoogleBusinessPage });
