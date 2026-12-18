import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "@/server/infra/next-compat.server";
import { getOrigin } from "@/server/infra/auth.server";
import { requireActor } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { provisioningSchema } from "@/server/infra/agency/provision-schema";
import { createRepository } from "@/server/infra/control-plane/github";
import { createVercelProject, vercelRequest } from "@/server/infra/control-plane/vercel";
import type { ProvisioningJob } from "@/server/infra/types/agency";


export async function POST(request: Request) {
  if (request.headers.get("origin") !== getOrigin())
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const actor = await requireActor(["admin"]).catch(() => null);
  if (!actor) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  if (process.env.CONTROL_PLANE_WRITES_ENABLED !== "true" ||
      process.env.AGENCY_PROVISION_ENABLED !== "true")
    return NextResponse.json({ error: "Agency provisioning is disabled" }, { status: 503 });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return NextResponse.json({ error: "JSON required" }, { status: 415 });
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[0-9a-f-]{36}$/i.test(key))
    return NextResponse.json({ error: "UUID Idempotency-Key required" }, { status: 400 });
  const bodyText = await request.text();
  if (bodyText.length > 80000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(bodyText); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = provisioningSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid project configuration", issues: parsed.error.issues.map(x => ({ field: x.path.join("."), message: x.message })) }, { status: 400 });
  const data = parsed.data;
  if (data.template.owner !== (process.env.GITHUB_OWNER || "omarreact"))
    return NextResponse.json({ error: "Unapproved GitHub template owner" }, { status: 403 });
  const db = agencyDb();
  const inputHash = createHash("sha256").update(JSON.stringify(data)).digest("hex");
  const jobRef = db.collection("provisioningJobs").doc(key);
  const projectId = randomUUID();
  const projectRef = db.doc("tenants/" + data.tenantId + "/projects/" + projectId);
  const slugRef = db.doc("tenants/" + data.tenantId + "/projectNames/" + data.slug);
  const now = Date.now();
  let job: ProvisioningJob = {
    id: key, projectId, tenantId: data.tenantId, status: "running",
    step: "reserved", inputHash, createdAt: now, updatedAt: now,
  };
  let duplicate: ProvisioningJob | null = null;
  try {
    await db.runTransaction(async tx => {
      const [existing, slug] = await Promise.all([tx.get(jobRef), tx.get(slugRef)]);
      if (existing.exists) {
        duplicate = existing.data() as ProvisioningJob;
        return;
      }
      if (slug.exists) throw new Error("Project slug already exists");
      const tenantRef = db.collection("tenants").doc(data.tenantId);
      const tenant = await tx.get(tenantRef);
      if (!tenant.exists) tx.create(tenantRef, { id: data.tenantId, name: data.tenantId, active: true, createdAt: now });
      tx.create(jobRef, job);
      tx.create(slugRef, { projectId, createdAt: now });
      tx.create(projectRef, {
        id: projectId, tenantId: data.tenantId, name: data.name,
        slug: data.slug, domain: data.domain, state: "Discovery", ownerId: actor.uid,
        provisioningStatus: "provisioning", createdAt: now, updatedAt: now,
      });
    });
  } catch {
    return NextResponse.json({ error: "Project name is already reserved or workflow storage is unavailable" }, { status: 409 });
  }
  if (duplicate) {
    const old = duplicate as ProvisioningJob;
    if (old.inputHash !== inputHash || old.tenantId !== data.tenantId)
      return NextResponse.json({ error: "Idempotency key conflicts with previous request" }, { status: 409 });
    return NextResponse.json({ job: publicJob(old), duplicate: true }, { status: 202 });
  }
  const update = async (step: string, extra: Partial<ProvisioningJob> = {}) => {
    job = { ...job, ...extra, step, updatedAt: Date.now() };
    await jobRef.set({ ...job }, { merge: true });
  };
  try {
    const repo = await createRepository({
      name: data.slug, private: data.private,
      template: data.template, description: data.name,
    });
    await update("github_created", { repository: repo.fullName });
    await projectRef.update({ githubRepo: repo.fullName, updatedAt: Date.now() });
    const vercel = await createVercelProject({
      name: data.slug, repository: repo.fullName, framework: "nextjs",
    });
    await update("vercel_created", { vercelProjectId: vercel.id });
    await projectRef.update({ vercelProjectId: vercel.id, vercelLinked: vercel.linked });
    await db.collection("providerProjects").doc(vercel.id).set({
      tenantId: data.tenantId, projectId, vercelProjectId: vercel.id,
    });
    for (const env of data.env) {
      await vercelRequest("/v10/projects/" + encodeURIComponent(vercel.id) + "/env", {
        method: "POST", body: env,
      });
    }
    await update("environments_configured");
    const domain = await vercelRequest<{ verified: boolean }>(
      "/v10/projects/" + encodeURIComponent(vercel.id) + "/domains",
      { method: "POST", body: { name: data.domain } },
    );
    await update("domain_attached");
    const participants = [actor.uid];
    const batch = db.batch();
    batch.set(db.collection("rooms").doc(projectId + "_internal"), {
      id: projectId + "_internal", tenantId: data.tenantId, projectId,
      type: "internal", name: "Internal", participants, createdAt: Date.now(),
    });
    batch.set(db.collection("rooms").doc(projectId + "_client"), {
      id: projectId + "_client", tenantId: data.tenantId, projectId,
      type: "client", name: "Client", participants, createdAt: Date.now(),
    });
    batch.set(db.doc("tenants/" + data.tenantId + "/members/" + actor.uid), {
      uid: actor.uid, role: "admin", active: true, addedAt: now,
    }, { merge: true });
    batch.update(projectRef, {
      provisioningStatus: domain.verified && vercel.linked ? "ready" : "dns_pending",
      domainVerified: domain.verified, updatedAt: Date.now(),
    });
    await batch.commit();
    await update("complete", { status: "complete" });
    return NextResponse.json({
      job: publicJob(job),
      project: { id: projectId, domain: data.domain, vercelLinked: vercel.linked, domainVerified: domain.verified },
      next: domain.verified && vercel.linked ? "Review deployment status" : "Complete GitHub binding and/or domain verification",
    }, { status: 202 });
  } catch (e) {
    const errorCode = e instanceof Error ? e.name : "provision_failed";
    try {
      await update("needs_attention", { status: "needs_attention", errorCode });
      await projectRef.update({ provisioningStatus: "needs_attention", updatedAt: Date.now() });
    } catch { /* Preserve existing provider resources; never retry automatically. */ }
    return NextResponse.json({
      job: publicJob(job), needsAttention: true,
      next: "Partial creation may have occurred. Inspect the job and provider resources before retrying.",
    }, { status: 202 });
  }
}

function publicJob(job: ProvisioningJob) {
  const { inputHash: _hash, ...safe } = job;
  void _hash;
  return safe;
}
