import { createFileRoute } from "@tanstack/react-router";
import { HostingPage } from "@/views/hosting";

export const Route = createFileRoute("/_ws/admin/hosting")({ component: HostingPage });
