// Ported unchanged from the admin app (app/api/webhooks/vercel), Agency OS deployment tracking in Firestore.
// Guard: verify() checks the HMAC-SHA1 x-vercel-signature with VERCEL_WEBHOOK_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";
import { agencyDb } from "@/server/infra/agency/firebase-admin";

type VercelEvent = {
  id: string; type: string; createdAt?: number;
  payload?: {
    projectId?: string; target?: string; team?: { id?: string };
    deployment?: {
      id?: string; url?: string; meta?: Record<string, string>;
    };
  };
};
function verify(body: string, received: string | null, secret: string): boolean {
  if (!received || !/^[\da-f]{40}$/i.test(received)) return false;
  const expected = createHmac("sha1", secret).update(body).digest();
  const actual = Buffer.from(received, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
const states: Record<string, "QUEUED" | "READY" | "ERROR" | "CANCELED"> = {
  "deployment.created": "QUEUED",
  "deployment.succeeded": "READY",
  "deployment.error": "ERROR",
  "deployment.canceled": "CANCELED",
};
export async function POST(request: Request) {
  const secret = process.env.VERCEL_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Webhook disabled" }, { status: 503 });
  const body = await request.text();
  if (body.length > 1000000) return Response.json({ error: "Payload too large" }, { status: 413 });
  if (!verify(body, request.headers.get("x-vercel-signature"), secret))
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  let event: VercelEvent;
  try { event = JSON.parse(body) as VercelEvent; }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!event || typeof event.id !== "string" || !/^[\w-]{1,150}$/.test(event.id) ||
      typeof event.type !== "string") return Response.json({ error: "Invalid event" }, { status: 400 });
  if (event.payload?.team?.id && event.payload.team.id !== process.env.VERCEL_TEAM_ID)
    return Response.json({ error: "Unexpected Vercel team" }, { status: 403 });
  const state = states[event.type];
  if (!state) return Response.json({ accepted: true, ignored: true });

  const providerId = event.payload?.projectId;
  const deploymentId = event.payload?.deployment?.id;
  if (!providerId || !/^prj_[\w]+$/.test(providerId) ||
      !deploymentId || !/^dpl_[\w]+$/.test(deploymentId))
    return Response.json({ error: "Invalid deployment fields" }, { status: 400 });
  const db = agencyDb();
  const mapping = await db.collection("providerProjects").doc(providerId).get();
  if (!mapping.exists) return Response.json({ accepted: true, unmanaged: true });
  const { tenantId, projectId } = mapping.data() as { tenantId: string; projectId: string };
  const projectRef = db.doc("tenants/" + tenantId + "/projects/" + projectId);
  const deploymentRef = projectRef.collection("deployments").doc(deploymentId);
  const eventRef = db.collection("webhookEvents").doc("vercel_" + event.id);
  const receivedAt = Date.now();
  // Provider timestamps can arrive out of order. Normalize to milliseconds and
  // never allow an older deployment event to replace the current project view.
  const createdAt = typeof event.createdAt === "number"
    ? (event.createdAt < 100000000000 ? event.createdAt * 1000 : event.createdAt)
    : receivedAt;
  try {
    const duplicate = await db.runTransaction(async tx => {
      const [previous, project, last] = await Promise.all([
        tx.get(eventRef), tx.get(projectRef), tx.get(deploymentRef),
      ]);
      if (previous.exists) return true;
      tx.create(eventRef, { eventId: event.id, provider: "vercel", type: event.type, projectId, createdAt, receivedAt: Date.now() });
      const prior = last.data()?.eventAt;
      if (typeof prior === "number" && createdAt < prior) return false;
      tx.set(deploymentRef, {
        id: deploymentId, projectId, tenantId, target: event.payload?.target === "production" ? "production" : "preview",
        status: state, url: event.payload?.deployment?.url || null,
        commitSha: event.payload?.deployment?.meta?.githubCommitSha || null,
        eventAt: createdAt, updatedAt: Date.now(), createdAt: last.data()?.createdAt || createdAt,
      }, { merge: true });
      const previousProjectEventAt = project.data()?.latestDeploymentEventAt;
      if (project.exists && (typeof previousProjectEventAt !== "number" || createdAt >= previousProjectEventAt)) {
        const changes: Record<string, unknown> = {
          latestDeploymentEventAt: createdAt,
          latestDeployment: {
            id: deploymentId, projectId, tenantId, target: event.payload?.target === "production" ? "production" : "preview",
            status: state, url: event.payload?.deployment?.url || null,
            commitSha: event.payload?.deployment?.meta?.githubCommitSha || null,
            createdAt, updatedAt: Date.now(),
          }, updatedAt: Date.now(),
        };
        // Production success is NOT equivalent to customer acceptance. Move only from QA into review.
        if (state === "READY" && event.payload?.target === "production" &&
            project.data()?.state === "QA / Staging") changes.state = "Client Review";
        tx.update(projectRef, changes);
      }
      return false;
    });
    return Response.json({ accepted: true, duplicate });
  } catch {
    // A non-2xx response allows Vercel to retry the verified delivery.
    return Response.json({ error: "Unable to record webhook" }, { status: 503 });
  }
}
