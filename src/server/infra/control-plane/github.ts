import { Octokit } from "@octokit/rest";
import { ControlPlaneError } from "./api";
import type { CreateRepo } from "./schemas";
import { starterFiles, type SiteType } from "./site-types";

export function githubClient() {
  const auth = process.env.GITHUB_PAT;
  if (!auth) throw new ControlPlaneError(503, "github_unconfigured", "GitHub automation token is not configured");
  return new Octokit({ auth, request: { timeout: 15000 } });
}

export async function createRepository(input: CreateRepo) {
  const github = githubClient();
  try {
    if (!input.template) {
      const identity = await github.users.getAuthenticated();
      if (identity.data.login.toLowerCase() !== (process.env.GITHUB_OWNER || "omarreact").toLowerCase())
        throw new ControlPlaneError(403, "github_owner", "GitHub token identity must match the configured repository owner");
    }
    const response = input.template
      ? await github.repos.createUsingTemplate({
          template_owner: input.template.owner,
          template_repo: input.template.repo,
          name: input.name,
          owner: process.env.GITHUB_OWNER || "omarreact",
          private: input.private,
          description: input.description,
          include_all_branches: false,
        })
      : await github.repos.createForAuthenticatedUser({
          name: input.name,
          private: input.private,
          description: input.description,
          auto_init: true,
        });
    return {
      id: response.data.id,
      name: response.data.name,
      fullName: response.data.full_name,
      url: response.data.html_url,
      private: response.data.private,
    };
  } catch (e: unknown) {
    if (e instanceof ControlPlaneError) throw e;
    const status = typeof e === "object" && e !== null && "status" in e ? Number(e.status) : 502;
    const retryAfter = typeof e === "object" && e !== null && "response" in e
      ? (e as { response?: { headers?: Record<string, string> } }).response?.headers?.["retry-after"] : undefined;
    if (status === 422) throw new ControlPlaneError(409, "github_conflict", "Repository already exists, or GitHub rejected its name");
    if (status === 401 || status === 403) throw new ControlPlaneError(502, "github_permission", "GitHub token lacks permission or hit a provider limit", retryAfter);
    if (status === 429) throw new ControlPlaneError(429, "rate_limit", "GitHub rate limit reached", retryAfter);
    throw new ControlPlaneError(502, "github_error", "GitHub repository creation failed");
  }
}

export async function populateRepository(fullName: string, siteType: SiteType, title: string) {
  const github = githubClient();
  const [owner, repo, ...others] = fullName.split("/");
  if (!owner || !repo || others.length !== 0 || owner !== (process.env.GITHUB_OWNER || "omarreact"))
    throw new ControlPlaneError(403, "github_owner", "Repository owner is not approved");
  const details = await github.repos.get({ owner, repo });
  const defaultBranch = details.data.default_branch;
  const ref = await github.git.getRef({ owner, repo, ref: "heads/" + defaultBranch });
  const commit = await github.git.getCommit({ owner, repo, commit_sha: ref.data.object.sha });
  const files = starterFiles(siteType, title);
  const tree = await github.git.createTree({
    owner, repo, base_tree: commit.data.tree.sha,
    tree: files.map(file => ({ path: file.path, mode: "100644" as const, type: "blob" as const, content: file.content })),
  });
  const created = await github.git.createCommit({
    owner, repo, message: "feat: initialize " + siteType + " starter",
    tree: tree.data.sha, parents: [ref.data.object.sha],
  });
  await github.git.updateRef({ owner, repo, ref: "heads/" + defaultBranch, sha: created.data.sha, force: false });
  return { sha: created.data.sha, branch: defaultBranch, files: files.length };
}
