import { z } from "zod";

const slug = z.string().min(2).max(80).regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/, "Use letters, digits, dots, hyphens or underscores");
const launchName = z.string().min(2).max(80).regex(/^[a-z][a-z0-9-]*$/, "Use lowercase letters, digits and hyphens");
const projectId = z.string().min(2).max(100).regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
const domain = z.string().min(4).max(253).transform(s => s.toLowerCase()).refine(
  s => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) && !s.split(".").some(x => x.startsWith("-") || x.endsWith("-")) && s !== "admin.pincodeit.com",
  "Enter a valid domain other than the admin portal itself"
);
export const createRepoSchema = z.object({
  name: slug,
  private: z.boolean().default(true),
  description: z.string().max(300).optional(),
  template: z.object({ owner: slug, repo: slug }).strict().optional(),
}).strict();
export const createProjectSchema = z.object({
  name: slug,
  repository: z.string().regex(/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/),
  framework: z.enum(["nextjs", "vite", "other"]).default("nextjs"),
}).strict();
export const environmentSchema = z.object({
  key: z.string().min(1).max(256).regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
  value: z.string().max(16000),
  type: z.enum(["encrypted", "sensitive", "plain"]).default("encrypted"),
  target: z.array(z.enum(["production", "preview", "development"])).min(1).max(3),
}).strict();
export const manageEnvSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), projectId, env: environmentSchema }).strict(),
  z.object({ action: z.literal("update"), projectId, envId: z.string().min(1).max(128), env: environmentSchema }).strict(),
  z.object({ action: z.literal("delete"), projectId, envId: z.string().min(1).max(128) }).strict(),
]);
export const addDomainSchema = z.object({ projectId, domain }).strict();
export const verifyDomainSchema = addDomainSchema;
export const readProjectSchema = z.object({ projectId }).strict();
export const launchSchema = z.object({
  name: launchName,
  siteType: z.enum(["html","react","nextjs","wordpress","nodejs","php","headless-wordpress"]).default("nextjs"),
  domain: domain.optional(),
  cmsOrigin: z.string().url().refine(s => s.startsWith("https://"), "CMS origin requires HTTPS").optional(),
  private: z.boolean().default(true),
  template: z.object({ owner: slug, repo: slug }).strict().optional(),
  env: z.array(environmentSchema).max(30).default([]),
}).strict().superRefine((input, ctx) => {
  if (["wordpress", "php"].includes(input.siteType) && input.env.length) ctx.addIssue({code:"custom",path:["env"],message:"PHP hosting environment must be configured at its PHP origin"});
  if (input.cmsOrigin && !["wordpress", "headless-wordpress"].includes(input.siteType)) ctx.addIssue({code:"custom",path:["cmsOrigin"],message:"CMS origin only applies to WordPress projects"});
});
export type CreateRepo = z.infer<typeof createRepoSchema>;
export type CreateProject = z.infer<typeof createProjectSchema>;
export type Launch = z.infer<typeof launchSchema>;
