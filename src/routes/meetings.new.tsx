import { createFileRoute, redirect } from "@tanstack/react-router";

// The Android and Windows apps open this address for "Start meeting"; meetings are started from /meet.
export const Route = createFileRoute("/meetings/new")({
  beforeLoad: () => {
    throw redirect({ to: "/meet" });
  },
});
