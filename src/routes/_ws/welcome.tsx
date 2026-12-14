import { createFileRoute } from "@tanstack/react-router";
import { WelcomePage } from "@/views/welcome";

export const Route = createFileRoute("/_ws/welcome")({ component: WelcomePage });
