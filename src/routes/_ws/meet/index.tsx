import { createFileRoute } from "@tanstack/react-router";
import { MeetHome } from "@/views/meet";

export const Route = createFileRoute("/_ws/meet/")({ component: MeetHome });
