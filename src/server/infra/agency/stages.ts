import type { ProjectStage } from "@/server/infra/types/agency";
export const transitions: Record<ProjectStage, readonly ProjectStage[]> = {
  "Discovery": ["UI/UX Design"],
  "UI/UX Design": ["In Development"],
  "In Development": ["QA / Staging"],
  "QA / Staging": ["Client Review", "In Development"],
  "Client Review": ["Production Deployed", "In Development"],
  "Production Deployed": ["Maintenance"],
  "Maintenance": ["In Development"],
};
