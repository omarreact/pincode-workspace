import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { getOrigin } from "@/server/infra/auth.server";
import { requireActor } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { githubClient } from "@/server/infra/control-plane/github";
const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  requiredApprovals: z.number().int().min(1).max(6).default(1),
}).strict();
export async function POST(request: Request) {
  try {
  if (request.headers.get("origin") !== getOrigin() || request.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const admin = await requireActor(["admin"]).catch(() => null);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (process.env.CONTROL_PLANE_WRITES_ENABLED !== "true")
    return NextResponse.json({ error: "Provider writes disabled" }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid protection configuration" }, { status: 400 });
  const { tenantId, projectId, requiredApprovals } = parsed.data;
  const project = await agencyDb().doc("tenants/" + tenantId + "/projects/" + projectId).get();
  const fullName = project.data()?.githubRepo;
  if (!fullName || typeof fullName !== "string")
    return NextResponse.json({ error: "Project has no linked GitHub repo" }, { status: 409 });
  const [owner, repo, ...extra] = fullName.split("/");
  if (owner !== (process.env.GITHUB_OWNER || "omarreact") || !repo || extra.length)
    return NextResponse.json({ error: "Repository is outside the approved owner scope" }, { status: 403 });
    const github = githubClient();
    const repoData = await github.repos.get({ owner, repo });
    const branch = repoData.data.default_branch;
    let protection;
    try { protection = (await github.repos.getBranchProtection({ owner, repo, branch })).data; }
    catch (error) {
      if (!error || typeof error !== "object" || !("status" in error) || error.status !== 404) throw error;
    }
    const approvals = Math.max(requiredApprovals, protection?.required_pull_request_reviews?.required_approving_review_count || 0);
    if (protection) {
      // Patch only review requirements; a full replacement with null checks or
      // restrictions would remove existing branch guarantees.
      await github.repos.updatePullRequestReviewProtection({
        owner, repo, branch, dismiss_stale_reviews: true,
        required_approving_review_count: approvals,
      });
      if (!protection.enforce_admins?.enabled) await github.repos.setAdminBranchProtection({ owner, repo, branch });
    } else {
      await github.repos.updateBranchProtection({
        owner, repo, branch, enforce_admins: true,
        required_status_checks: null, restrictions: null,
        required_pull_request_reviews: { dismiss_stale_reviews: true,
          require_code_owner_reviews: false, required_approving_review_count: approvals },
      });
    }
    return NextResponse.json({ ok: true, branch, requiredApprovals: approvals });
  } catch {
    return NextResponse.json({ error: "GitHub branch protection was rejected; check repository permissions and GitHub plan" }, { status: 502 });
  }
}
