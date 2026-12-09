import { createFileRoute } from "@tanstack/react-router";
import { RolesPage } from "@/views/admin";

export const Route = createFileRoute("/_ws/admin/roles")({ component: RolesPage });
