/**
 * Validation for a project's infrastructure links (project_infra): Vercel project, domain and
 * cPanel account/folder. Pure so it can be unit-tested. Empty strings clear a field.
 */
export type ProjectInfraInput = {
  projectId: string;
  hosting: "vercel" | "external" | "hybrid";
  vercelProjectId: string;
  vercelProjectName: string;
  domain: string;
  cpanelAccount: string;
  cpanelDocroot: string;
};

const HOSTINGS = new Set(["vercel", "external", "hybrid"]);
const DOMAIN_RE = /^(?=.{3,253}$)(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/;

export function cleanDomain(raw: string): string {
  return raw.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].split("?")[0].replace(/\.$/, "");
}

/** Returns the cleaned input or throws an Error with a plain message. */
export function validateProjectInfra(raw: Record<string, unknown>): ProjectInfraInput {
  const s = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : "");
  const projectId = s("projectId");
  if (!/^[a-zA-Z0-9_-]{3,64}$/.test(projectId)) throw new Error("Unknown project.");
  const hosting = (s("hosting") || "vercel") as ProjectInfraInput["hosting"];
  if (!HOSTINGS.has(hosting)) throw new Error("Choose Vercel, external hosting or both.");
  const vercelProjectId = s("vercelProjectId");
  if (vercelProjectId && !/^prj_[A-Za-z0-9]{8,64}$/.test(vercelProjectId)) throw new Error("A Vercel project ID starts with prj_.");
  const vercelProjectName = s("vercelProjectName");
  if (vercelProjectName && !/^[a-z0-9._-]{1,100}$/.test(vercelProjectName)) throw new Error("The Vercel project name can use lowercase letters, digits, dots, dashes and underscores.");
  const domain = s("domain") ? cleanDomain(s("domain")) : "";
  if (domain && !DOMAIN_RE.test(domain)) throw new Error("Enter a domain like example.com.");
  const cpanelAccount = s("cpanelAccount");
  if (cpanelAccount && !/^[a-z][a-z0-9_]{0,31}$/i.test(cpanelAccount)) throw new Error("The cPanel account name does not look valid.");
  const cpanelDocroot = s("cpanelDocroot").replace(/^\/+|\/+$/g, "");
  // Rejecting control characters is the intent of this regex.
  // eslint-disable-next-line no-control-regex
  if (cpanelDocroot && (cpanelDocroot.length > 200 || cpanelDocroot.split("/").some((p) => !p || p === "." || p === "..") || /[\\%:\u0000-\u001f]/.test(cpanelDocroot))) {
    throw new Error("The website folder must be a path inside the account, like public_html/site.");
  }
  return { projectId, hosting, vercelProjectId, vercelProjectName, domain, cpanelAccount, cpanelDocroot };
}
