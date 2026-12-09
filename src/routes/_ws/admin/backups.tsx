import { createFileRoute } from "@tanstack/react-router";
import { BackupsPage } from "@/views/admin";

export const Route = createFileRoute("/_ws/admin/backups")({ component: BackupsPage });
