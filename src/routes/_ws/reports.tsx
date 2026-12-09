import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/views/reports";

export const Route = createFileRoute("/_ws/reports")({ component: ReportsPage });
