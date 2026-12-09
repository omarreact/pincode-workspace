import { createFileRoute } from "@tanstack/react-router";
import { MilestonesPage } from "@/views/work";

export const Route = createFileRoute("/_ws/milestones")({ component: MilestonesPage });
