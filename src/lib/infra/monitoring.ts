/**
 * "Live monitoring" on the Infrastructure overview. The old admin page showed a fixed
 * "Not connected" label; this summarises real deployment states from the Vercel API.
 */
export type ProjectState = { id: string; name: string; state: string | null };
export type MonitoringSummary =
  | { connected: false; reason: string }
  | { connected: true; projects: number; ready: number; failing: number; building: number; unknown: number; failingNames: string[] };

const READY = new Set(["READY"]);
const FAILING = new Set(["ERROR", "CANCELED"]);
const BUILDING = new Set(["BUILDING", "QUEUED", "INITIALIZING"]);

export function summarise(projects: ProjectState[]): MonitoringSummary {
  let ready = 0, failing = 0, building = 0, unknown = 0;
  const failingNames: string[] = [];
  for (const project of projects) {
    const state = (project.state ?? "").toUpperCase();
    if (READY.has(state)) ready += 1;
    else if (FAILING.has(state)) { failing += 1; failingNames.push(project.name); }
    else if (BUILDING.has(state)) building += 1;
    else unknown += 1;
  }
  return { connected: true, projects: projects.length, ready, failing, building, unknown, failingNames: failingNames.slice(0, 5) };
}

type VercelProject = {
  id: string;
  name: string;
  targets?: { production?: { readyState?: string } | null } | null;
  latestDeployments?: Array<{ readyState?: string; state?: string }>;
};

/** The production state of a project as returned by GET /v9/projects. */
export function productionState(project: VercelProject): string | null {
  return project.targets?.production?.readyState ?? project.latestDeployments?.[0]?.readyState ?? project.latestDeployments?.[0]?.state ?? null;
}
