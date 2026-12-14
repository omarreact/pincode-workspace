import { createFileRoute } from "@tanstack/react-router";
import { LicensesPage } from "@/views/licenses";

export const Route = createFileRoute("/_ws/admin/licenses")({ component: LicensesPage });
