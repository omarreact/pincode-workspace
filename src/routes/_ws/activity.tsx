import { createFileRoute } from "@tanstack/react-router";
import { ActivityPage } from "@/views/people";

export const Route = createFileRoute("/_ws/activity")({ component: ActivityPage });
