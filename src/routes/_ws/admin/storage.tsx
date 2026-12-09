import { createFileRoute } from "@tanstack/react-router";
import { StoragePage } from "@/views/admin";

export const Route = createFileRoute("/_ws/admin/storage")({ component: StoragePage });
