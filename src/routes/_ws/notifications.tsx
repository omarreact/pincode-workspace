import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/views/people";

export const Route = createFileRoute("/_ws/notifications")({ component: NotificationsPage });
