import { createFileRoute } from "@tanstack/react-router";
import { NearbyPage } from "@/views/nearby";

export const Route = createFileRoute("/_ws/nearby")({ component: NearbyPage });
