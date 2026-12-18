import { z } from "zod";
import { mutate, read, ControlPlaneError } from "@/server/infra/control-plane/api";
import { launchSchema } from "@/server/infra/control-plane/schemas";
import { createRepository, populateRepository } from "@/server/infra/control-plane/github";
import { createVercelProject, vercelRequest } from "@/server/infra/control-plane/vercel";
import { claimLaunch, getLaunch, saveLaunch, saveCatalogEntry, type LaunchState } from "@/server/infra/control-plane/ledger";
import { definition } from "@/server/infra/control-plane/site-types";

const keySchema = z.string().uuid();

export async function GET(request: Request) {
  return read(request, async () => {
    const key = keySchema.parse(new URL(request.url).searchParams.get("key"));
    return { launch: await getLaunch(key) };
  });
}
export async function POST(request: Request) {
  const key = request.headers.get("idempotency-key");
  return mutate(request, launchSchema, async (data, actorId) => {
    if (process.env.CONTROL_PLANE_LAUNCH_ENABLED !== "true")
      throw new ControlPlaneError(503, "launch_disabled", "Project provisioning is disabled");
    const id = keySchema.parse(key);
    const site = definition(data.siteType);
    const state: LaunchState = {
      key: id, name: data.name, domain: data.domain, cmsOrigin: data.cmsOrigin,
      siteType: data.siteType, hosting: site.hosting,
      status: "running", stage: "claimed", updatedAt: new Date().toISOString(),
    };
    if (!await claimLaunch(id, state)) {
      const old = await getLaunch(id);
      if (old?.name !== data.name || old?.siteType !== data.siteType ||
          old?.domain !== data.domain || old?.cmsOrigin !== data.cmsOrigin)
        throw new ControlPlaneError(409, "idempotency_conflict", "The idempotency key belongs to another configuration");
      return { launch: old, duplicate: true };
    }
    const persist = async (stage: string) => {
      state.stage = stage;
      state.updatedAt = new Date().toISOString();
      await saveLaunch(id, state);
      if (state.repo) await saveCatalogEntry(state, actorId);
    };
    try {
      const repo = await createRepository({
        name: data.name, private: data.private, template: data.template,
        description: site.label + " managed by PINCODE IT",
      });
      state.repo = { fullName: repo.fullName, url: repo.url };
      await persist("github_created");

      if (!data.template) {
        await populateRepository(repo.fullName, data.siteType, data.name);
        await persist("source_initialized");
      } else {
        await persist("template_cloned");
      }

      if (site.hosting === "external") {
        state.status = "awaiting_origin";
        state.next = data.cmsOrigin
          ? "Configure the existing PHP origin, database, SSL and deployment automation. Repository is ready."
          : "Connect a managed PHP/VPS origin, database, HTTPS and backups to install the application.";
        await persist("php_origin_required");
        return { launch: state, duplicate: false };
      }

      const project = await createVercelProject({
        name: data.name, repository: repo.fullName, framework: site.framework,
      });
      state.project = project;
      await persist("vercel_created");

      for (const env of data.env) {
        await vercelRequest("/v10/projects/" + encodeURIComponent(project.id) + "/env", {
          method: "POST", body: env,
        });
      }
      await persist("environments_configured");

      if (data.domain) {
        const domain = await vercelRequest<{ verified: boolean }>(
          "/v10/projects/" + encodeURIComponent(project.id) + "/domains",
          { method: "POST", body: { name: data.domain } },
        );
        state.domainVerified = domain.verified;
        await persist("domain_attached");
      }

      state.status = site.hosting === "hybrid" ? "awaiting_origin"
        : !project.linked ? "partial"
        : data.domain && !state.domainVerified ? "awaiting_dns" : "complete";
      state.next = site.hosting === "hybrid"
        ? "Configure the separate HTTPS WordPress origin, WPGraphQL, Cloudinary and publishing secrets; verify the Vercel frontend build."
        : !project.linked
          ? "Confirm GitHub/Vercel repository linking, then verify the initial deployment."
          : data.domain && !state.domainVerified
            ? "Verify Vercel DNS challenge records and then check the initial build."
            : "Project created. Check the latest Vercel deployment before treating the website as live.";
      await persist("provisioned");
      return { launch: state, duplicate: false };
    } catch (error) {
      state.status = "partial";
      state.stage = error instanceof ControlPlaneError ? error.code : "provider_error";
      state.next = "Creation may be partial. Inspect recorded GitHub/Vercel resources before retrying. Do not reuse the project name.";
      await persist(state.stage);
      return { launch: state, duplicate: false, needsAttention: true };
    }
  }, 202);
}
