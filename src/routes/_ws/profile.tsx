import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/views/profile";

export const Route = createFileRoute("/_ws/profile")({ component: ProfilePage });
