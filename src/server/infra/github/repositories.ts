import { ControlPlaneError } from "@/server/infra/control-plane/api";

const PAGE_SIZE = 100;
const MAX_PAGES = 10;

export type RepositoryItem = {
  id: number;
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  homepage: string | null;
  visibility: "public" | "private";
  archived: boolean;
  fork: boolean;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  pushedAt: string | null;
  updatedAt: string | null;
};

export type RepositoryCatalog = {
  owner: string;
  checkedAt: string;
  repositories: RepositoryItem[];
  total: number;
  publicCount: number;
  privateCount: number;
  archivedCount: number;
  mode: "public_only" | "token_scoped";
  notice: string;
  truncated: boolean;
};

type GitHubRecord = Record<string, unknown>;

function asRecord(input: unknown): GitHubRecord {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    ? input as GitHubRecord : {};
}

function str(input: unknown, max = 300): string | null {
  return typeof input === "string" && input.trim() ? input.slice(0, max) : null;
}

function number(input: unknown): number {
  return typeof input === "number" && Number.isFinite(input) && input >= 0 ? input : 0;
}

function githubUrl(owner: string, name: string): string {
  return "https://github.com/" + encodeURIComponent(owner) + "/" + encodeURIComponent(name);
}

function safeHomepage(input: unknown): string | null {
  const value = str(input, 2048);
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function normalize(input: unknown, expectedOwner: string): RepositoryItem | null {
  const repo = asRecord(input);
  const owner = asRecord(repo.owner);
  const login = str(owner.login, 39);
  const name = str(repo.name, 100);
  if (!login || !name || login.toLowerCase() !== expectedOwner.toLowerCase()
      || !/^[A-Za-z0-9_.-]+$/.test(name)) return null;

  const id = number(repo.id);
  if (!id) return null;

  return {
    id,
    name,
    fullName: login + "/" + name,
    url: githubUrl(login, name),
    description: str(repo.description, 500),
    homepage: safeHomepage(repo.homepage),
    visibility: repo.private === true ? "private" : "public",
    archived: repo.archived === true,
    fork: repo.fork === true,
    language: str(repo.language, 60),
    stars: number(repo.stargazers_count),
    forks: number(repo.forks_count),
    openIssues: number(repo.open_issues_count),
    defaultBranch: str(repo.default_branch, 100) || "main",
    pushedAt: str(repo.pushed_at, 40),
    updatedAt: str(repo.updated_at, 40),
  };
}

async function requestPage(endpoint: string, token?: string): Promise<unknown[]> {
  const response = await fetch(endpoint, {
    method: "GET",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(9000),
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Pincode-Admin-Repository-Directory",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
  });
  if (!response.ok) {
    // Avoid sending provider response bodies or access token details to the client.
    throw new Error("GitHub returned HTTP " + response.status);
  }
  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) throw new Error("Unexpected GitHub repository list response");
  return payload;
}

async function listPages(buildUrl: (page: number) => string, token?: string) {
  const items: unknown[] = [];
  let truncated = false;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const current = await requestPage(buildUrl(page), token);
    items.push(...current);
    if (current.length < PAGE_SIZE) return { items, truncated };
    if (page === MAX_PAGES) truncated = true;
  }
  return { items, truncated };
}

export async function getRepositoryCatalog(): Promise<RepositoryCatalog> {
  const owner = (process.env.GITHUB_OWNER || "omarreact").trim();
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(owner)) {
    throw new ControlPlaneError(503, "github_owner_configuration", "GitHub repository owner is not configured correctly");
  }

  const token = process.env.GITHUB_PAT?.trim();
  const publicRequest = listPages(page =>
    "https://api.github.com/users/" + encodeURIComponent(owner) +
    "/repos?type=owner&sort=updated&per_page=" + PAGE_SIZE + "&page=" + page);

  // Using /user/repos rather than /users/:owner/repos allows a scoped GitHub token
  // to expose private repositories that the installation is authorized to read.
  // The resulting list is filtered to the intended owner before reaching the client.
  const authorizedRequest = token
    ? listPages(page =>
      "https://api.github.com/user/repos?affiliation=owner,collaborator,organization_member" +
      "&sort=updated&per_page=" + PAGE_SIZE + "&page=" + page, token)
    : null;

  const [publicResult, authorizedResult] = await Promise.all([
    publicRequest.then(value => ({ ok: true as const, value }), () => ({ ok: false as const })),
    authorizedRequest
      ? authorizedRequest.then(value => ({ ok: true as const, value }), () => ({ ok: false as const }))
      : Promise.resolve({ ok: false as const }),
  ]);

  if (!publicResult.ok && !authorizedResult.ok) {
    throw new ControlPlaneError(502, "github_repositories_unavailable",
      "GitHub repositories cannot be retrieved at the moment; retry later.");
  }

  const combined = [
    ...(publicResult.ok ? publicResult.value.items : []),
    ...(authorizedResult.ok ? authorizedResult.value.items : []),
  ];
  const map = new Map<number, RepositoryItem>();
  for (const item of combined) {
    const normalized = normalize(item, owner);
    if (normalized) map.set(normalized.id, normalized);
  }
  const repositories = [...map.values()].sort((a, b) =>
    (Date.parse(b.pushedAt || b.updatedAt || "") || 0) -
    (Date.parse(a.pushedAt || a.updatedAt || "") || 0) || a.name.localeCompare(b.name));
  const tokenScoped = authorizedResult.ok;
  const truncated =
    (publicResult.ok && publicResult.value.truncated) ||
    (authorizedResult.ok && authorizedResult.value.truncated);

  let notice: string;
  if (!token) notice = "Public repositories only. Configure a read-scoped GITHUB_PAT on Vercel to include authorized private repositories.";
  else if (!tokenScoped) notice = "GitHub token could not list authorized repositories. Showing public repositories only; check token access and permissions.";
  else if (!publicResult.ok) notice = "Authenticated repositories loaded, but public repository discovery failed. Results may be incomplete.";
  else notice = "Public and token-authorized repositories combined. GitHub token access determines which private repositories are visible.";
  if (truncated) notice += " GitHub pagination limit reached; the list may be incomplete.";

  return {
    owner,
    checkedAt: new Date().toISOString(),
    repositories,
    total: repositories.length,
    publicCount: repositories.filter(r => r.visibility === "public").length,
    privateCount: repositories.filter(r => r.visibility === "private").length,
    archivedCount: repositories.filter(r => r.archived).length,
    mode: tokenScoped ? "token_scoped" : "public_only",
    notice,
    truncated,
  };
}
