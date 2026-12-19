import { z } from "zod";

export const services = ["Website & business solutions", "E-commerce", "Application & software development", "Mobile app development", "Web hosting & technical support", "IT consulting", "Performance improvement", "Security & reliability", "Managed support", "Digital improvement", "Not sure yet"] as const;
export const priorities = ["New project", "Improve an existing project", "Fix a problem", "Ongoing support"] as const;
export const timelines = ["As soon as possible", "Within a month", "Within 3 months", "Just exploring"] as const;
const phone = z.string().trim().max(30).regex(/^\+?[0-9 ()-]{7,30}$/).refine(v => v.replace(/\D/g, "").length >= 7 && v.replace(/\D/g, "").length <= 15);
export const enquirySchema = z.object({
  requestId: z.uuid(), name: z.string().trim().min(2).max(120),
  email: z.email().max(254).transform(v => v.toLowerCase()), phone,
  whatsapp: z.union([phone, z.literal("")]),
  service: z.enum(services), priority: z.enum(priorities), timeline: z.enum(timelines),
  preferredContact: z.enum(["email", "phone", "whatsapp"]),
  message: z.string().trim().min(10).max(2000),
  consent: z.literal(true), website: z.literal(""),
}).strict().refine(v => v.preferredContact !== "whatsapp" || Boolean(v.whatsapp), {
  message: "Add your WhatsApp number", path: ["whatsapp"],
});
export type Enquiry = z.infer<typeof enquirySchema>;
export const chatSchema = z.object({
  message: z.string().trim().min(1).max(800),
  history: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().trim().min(1).max(1600) }).strict()).max(6).default([]),
}).strict().refine(v => v.history.length % 2 === 0 && v.history.every((item, i) => item.role === (i % 2 === 0 ? "user" : "model")), { message: "Invalid conversation history" });
export type ChatInput = z.infer<typeof chatSchema>;
export function publicOrigin(origin: string | null): string | null {
  return origin === "https://www.pincodeit.com" || origin === "https://pincodeit.com" ? origin : null;
}

/** Contact fields are stored for staff follow-up; never include them in model context. */
export function leadRecord(data: Enquiry, now: number) {
  return { id: data.requestId, name: data.name, email: data.email, phone: data.phone,
    whatsapp: data.whatsapp, preferredContact: data.preferredContact,
    company: data.name, service: data.service, priority: data.priority, timeline: data.timeline,
    source: "public-website", notes: data.message, status: "new", revision: 1,
    consent: { contact: true, version: "2026-10-19", at: now },
    createdAt: now, updatedAt: now, createdBy: "public-website" };
}
