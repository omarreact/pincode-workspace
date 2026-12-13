import { createFileRoute } from "@tanstack/react-router";
import { NotepadPage } from "@/views/notepad";

export const Route = createFileRoute("/_ws/notepad")({ component: NotepadPage });
