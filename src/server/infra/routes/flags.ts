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
  agencyConfigured: boolean;
  agencyProvision: boolean;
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
    // Same rules as the admin app's lib/agency/config.ts (server credentials only; the
    // Firebase browser SDK is not used in the workspace).
    agencyConfigured: has("FIREBASE_PROJECT_ID") && has("FIREBASE_CLIENT_EMAIL") && has("FIREBASE_PRIVATE_KEY"),
    agencyProvision: has("FIREBASE_PROJECT_ID") && has("FIREBASE_CLIENT_EMAIL") && has("FIREBASE_PRIVATE_KEY") &&
      has("GITHUB_PAT") && has("VERCEL_TOKEN") && has("VERCEL_TEAM_ID") &&
      on("AGENCY_PROVISION_ENABLED") && on("CONTROL_PLANE_WRITES_ENABLED"),
  };
}

export async function GET(request: Request) {
  return read(request, async () => flagsFrom(process.env));
}
