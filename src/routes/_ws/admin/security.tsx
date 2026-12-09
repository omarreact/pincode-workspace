import { createFileRoute } from "@tanstack/react-router";
import { AuditPage } from "@/views/admin";

export const Route = createFileRoute("/_ws/admin/security")({ component: AuditPage });
