import { createFileRoute } from "@tanstack/react-router";
import { BrandingPage } from "@/views/branding";

export const Route = createFileRoute("/_ws/admin/branding")({ component: BrandingPage });
