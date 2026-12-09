import { createFileRoute } from "@tanstack/react-router";
import { GithubPage } from "@/views/github";

export const Route = createFileRoute("/_ws/github")({ component: GithubPage });
