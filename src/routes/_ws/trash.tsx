import { createFileRoute } from "@tanstack/react-router";
import { TrashPage } from "@/views/trash";

export const Route = createFileRoute("/_ws/trash")({ component: TrashPage });
