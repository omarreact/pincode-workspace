import { z } from "zod";
export const provisioningSchema = z.object({
  tenantId: z.string().min(2).max(48).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(70),
  slug: z.string().min(2).max(70).regex(/^[a-z][a-z0-9-]+$/),
  domain: z.string().min(4).max(253).toLowerCase().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/).refine(s => s !== "admin.pincodeit.com"),
  private: z.boolean().default(true),
  template: z.object({
    owner: z.string().regex(/^[\w.-]+$/),
    repo: z.string().regex(/^[\w.-]+$/),
  }).strict(),
  env: z.array(z.object({
    key: z.string().regex(/^[A-Z_a-z][A-Z_a-z0-9]*$/),
    value: z.string().min(1).max(8000),
    type: z.enum(["encrypted", "sensitive"]).default("encrypted"),
    target: z.array(z.enum(["production", "preview", "development"])).min(1),
  }).strict()).max(30).default([]),
}).strict();
export type ProvisionInput = z.infer<typeof provisioningSchema>;
