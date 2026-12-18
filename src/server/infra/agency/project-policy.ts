import { transitions } from "./stages";
import type { AgencyRole, ProjectStage } from "@/server/infra/types/agency";

export function allowedProjectStages(state: ProjectStage, role: AgencyRole): readonly ProjectStage[] {
  if (role === "client") return [];
  return (transitions[state] || []).filter(stage =>
    role === "designer" ? stage === "In Development" :
    role === "developer" ? ["In Development", "QA / Staging", "Client Review"].includes(stage) : true);
}
