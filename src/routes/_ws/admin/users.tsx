import { createFileRoute } from "@tanstack/react-router";
import { TeamPage } from "@/views/people";

export const Route = createFileRoute("/_ws/admin/users")({ component: () => <TeamPage /> });
