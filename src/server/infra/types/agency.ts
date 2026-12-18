export type AgencyRole = "admin" | "project_manager" | "developer" | "designer" | "client";
export type ProjectStage = "Discovery" | "UI/UX Design" | "In Development" | "QA / Staging" | "Client Review" | "Production Deployed" | "Maintenance";
export type ProvisioningStatus = "provisioning" | "dns_pending" | "ready" | "needs_attention";
export type ChatChannel = "internal" | "client";

export interface User {
  id: string; name: string; email: string | null; role: AgencyRole;
  active: boolean; createdAt: number; updatedAt: number;
}
export interface Tenant {
  id: string; name: string; createdAt: number; active: boolean;
}
export interface TenantMember {
  uid: string; role: AgencyRole; active: boolean; addedAt: number;
}
export interface ProjectMember {
  uid: string; role: AgencyRole; active: boolean; assignedAt: number;
}
export interface Project {
  id: string; tenantId: string; name: string; slug: string; domain: string;
  state: ProjectStage; provisioningStatus: ProvisioningStatus;
  ownerId: string; githubRepo?: string; vercelProjectId?: string;
  vercelLinked?: boolean; domainVerified?: boolean;
  createdAt: number; updatedAt: number; latestDeployment?: DeploymentConfig;
}
export interface Room {
  id: string; tenantId: string; projectId: string; type: ChatChannel;
  name: string; participants: string[]; createdAt: number;
}
export interface Message {
  id: string; senderId: string; content: string; createdAt: unknown;
}
export interface DeploymentConfig {
  id: string; projectId: string; tenantId: string;
  target: "production" | "preview" | "development";
  status: "QUEUED" | "BUILDING" | "READY" | "ERROR" | "CANCELED";
  url?: string; commitSha?: string; createdAt: number; updatedAt: number;
}
export interface ProvisioningJob {
  id: string; tenantId: string; projectId: string;
  status: "running" | "complete" | "needs_attention";
  step: string; inputHash: string;
  repository?: string; vercelProjectId?: string;
  errorCode?: string; createdAt: number; updatedAt: number;
}
