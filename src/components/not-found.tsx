import { Link } from "@tanstack/react-router";
import { BrandLockup } from "./brand";

export function NotFound() {
  return (
    <main className="pin-auth grid min-h-screen place-items-center px-6 text-ink">
      <div className="max-w-md text-center">
        <div className="mb-6 flex justify-center"><BrandLockup detail="Team Workspace" /></div>
        <p className="text-sm font-semibold tracking-brand text-accent">404</p>
        <h1 className="mt-2 text-2xl font-semibold">That page is not in the workspace</h1>
        <p className="mt-2 text-sm text-muted">The address does not match a project, task, file, or conversation.</p>
        <Link to="/dashboard" className="pin-btn-primary mt-5 inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold">
          Back to overview
        </Link>
      </div>
    </main>
  );
}