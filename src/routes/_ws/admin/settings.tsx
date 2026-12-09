import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/views/admin";

export const Route = createFileRoute("/_ws/admin/settings")({ component: SettingsPage });
