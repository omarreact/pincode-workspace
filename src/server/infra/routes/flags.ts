import { read } from "@/server/infra/control-plane/api";

/**
 * On/off flags the admin pages used to read from the environment on the server. Only booleans
 * and the GitHub owner name leave the server; never a key or token.
 */
export type InfraFlags = {
  githubOwner: string;
  githubConfigured: boolean;
  githubFileWrites: boolean;
  controlPlaneWrites: boolean;
  controlPlaneLaunch: boolean;
  vercelConfigured: boolean;
  cloudinaryConfigured: boolean;
  cloudinaryUploads: boolean;
  agencyOperations: boolean;
};

export function flagsFrom(env: Record<string, string | undefined>): InfraFlags {
  const on = (name: string) => env[name] === "true";
  const has = (name: string) => Boolean(env[name]?.trim());
  return {
    githubOwner: env.GITHUB_OWNER?.trim() || "omarreact",
    githubConfigured: has("GITHUB_PAT"),
    githubFileWrites: on("GITHUB_FILE_WRITES_ENABLED") && has("GITHUB_PAT"),
    controlPlaneWrites: on("CONTROL_PLANE_WRITES_ENABLED"),
    controlPlaneLaunch: on("CONTROL_PLANE_LAUNCH_ENABLED"),
    vercelConfigured: has("VERCEL_TOKEN") && has("VERCEL_TEAM_ID"),
    cloudinaryConfigured: has("CLOUDINARY_CLOUD_NAME") && has("CLOUDINARY_API_KEY") && has("CLOUDINARY_API_SECRET"),
    cloudinaryUploads: on("CLOUDINARY_UPLOADS_ENABLED"),
    agencyOperations: on("AGENCY_OPERATIONS_ENABLED"),
  };
}

export async function GET(request: Request) {
  return read(request, async () => flagsFrom(process.env));
}
