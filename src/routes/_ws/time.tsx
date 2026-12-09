import { createFileRoute } from "@tanstack/react-router";
import { TimePage } from "@/views/work";

export const Route = createFileRoute("/_ws/time")({ component: TimePage });
