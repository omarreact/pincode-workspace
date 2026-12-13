import { createFileRoute } from "@tanstack/react-router";
import { HelpPage } from "@/views/help";

export const Route = createFileRoute("/_ws/help")({ component: HelpPage });
