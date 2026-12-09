import { createFileRoute } from "@tanstack/react-router";
import { CalendarPage } from "@/views/work";

export const Route = createFileRoute("/_ws/calendar")({ component: CalendarPage });
