import { createFileRoute } from "@tanstack/react-router";
import { RoadmapPage } from "@/views/work";

export const Route = createFileRoute("/_ws/roadmap")({ component: RoadmapPage });
