import { z } from "zod";

export const tenantIdSchema = z.string().trim().regex(/^[a-z0-9][a-z0-9-]{1,47}$/);
export const uuidSchema = z.string().uuid();
export const leadStatusSchema = z.enum(["new", "contacted", "qualified", "proposal", "won", "lost"]);
export const emailSchema = z.email().max(254);
const person = z.string().trim().min(2).max(120);
const short = z.string().trim().min(2).max(160);
const notes = z.string().trim().max(2000);
export const leadCreateSchema = z.object({
  action: z.literal("create"),
  name: person, email: emailSchema, company: short,
  source: z.string().trim().max(100).default("direct"),
  notes: notes.default(""),
}).strict();
export const leadUpdateSchema = z.object({
  action: z.literal("update"),
  id: uuidSchema, revision: z.number().int().positive(),
  status: leadStatusSchema, notes: notes.optional(),
}).strict();
export const leadConvertSchema = z.object({
  action: z.literal("convert"),
  id: uuidSchema, revision: z.number().int().positive(),
  tenantId: tenantIdSchema, clientName: short,
}).strict();
export const leadMutationSchema = z.discriminatedUnion("action", [
  leadCreateSchema, leadUpdateSchema, leadConvertSchema,
]);
export const clientMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"), tenantId: tenantIdSchema,
    name: short, contactEmail: emailSchema,
  }).strict(),
  z.object({
    action: z.literal("update"), tenantId: tenantIdSchema,
    revision: z.number().int().positive(),
    name: short, contactEmail: emailSchema,
  }).strict(),
]);
export const projectRecordSchema = z.object({
  tenantId: tenantIdSchema, name: short,
  slug: tenantIdSchema,
  domain: z.string().trim().max(255).regex(/^$|^(?:[a-z0-9-]+\.)+[a-z]{2,}$/),
  description: notes.default(""),
}).strict();
export const projectMemberRoleSchema = z.enum(["project_manager", "developer", "designer", "client"]);
export const opsRoles = ["admin", "project_manager"] as const;
export function canReviewDeliverable(role: string) { return role === "client"; }
export function canPublishDeliverable(role: string) {
  return ["admin", "project_manager", "developer", "designer"].includes(role);
}
export function canManageLeads(role: string) {
  return role === "admin" || role === "project_manager";
}

export const taskTransitions = {
  todo: ["in_progress"],
  in_progress: ["todo", "review"],
  review: ["in_progress", "done"],
  done: ["in_progress"],
} as const satisfies Record<string, readonly string[]>;
