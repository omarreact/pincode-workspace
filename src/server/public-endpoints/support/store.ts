import { createHmac, createHash } from "node:crypto";
import { Timestamp, type Transaction, type Firestore } from "firebase-admin/firestore";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { SupportError } from "./http";
import { leadRecord, type Enquiry } from "./schema";

function clientKey(request: Request) {
  const salt = process.env.SESSION_SECRET;
  if (!salt || salt.length < 32) throw new SupportError(503, "Support is temporarily unavailable. Please contact us by email.");
  // Vercel overwrites x-forwarded-for at its trusted proxy boundary. Never accept an IP in the body.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) throw new SupportError(503, "Support is temporarily unavailable. Please contact us by email.");
  return createHmac("sha256", salt).update(ip).digest("hex");
}
async function budget(tx: Transaction, db: Firestore, request: Request, kind: "enquiry" | "chat", now: number) {
  const hour = Math.floor(now / 3600000), day = Math.floor(now / 86400000);
  const limits = kind === "chat" ? [20, 300] : [5, 1000];
  const refs = [db.collection("publicSupportLimits").doc(`${kind}-${hour}-${clientKey(request)}`),
    db.collection("publicSupportLimits").doc(`${kind}-global-${day}`)];
  const snapshots = await Promise.all(refs.map(ref => tx.get(ref)));
  if (snapshots.some((snap, i) => Number(snap.data()?.count || 0) >= limits[i]))
    throw new SupportError(429, "Support request limit reached. Please try later or email our team.");
  snapshots.forEach((snap, i) => tx.set(refs[i], { count: Number(snap.data()?.count || 0) + 1,
    expiresAt: Timestamp.fromMillis((i === 0 ? hour + 1 : (day + 1) * 24) * 3600000) }));
}
export async function saveEnquiry(request: Request, data: Enquiry) {
  const db = agencyDb(), now = Date.now();
  const lead = db.collection("agencyLeads").doc(data.requestId);
  const receipt = db.collection("publicEnquiryReceipts").doc(data.requestId);
  const fingerprint = createHash("sha256").update(JSON.stringify(data)).digest("hex");
  return db.runTransaction(async tx => {
    const existing = await tx.get(receipt);
    if (existing.exists) {
      if (existing.data()?.fingerprint !== fingerprint) throw new SupportError(409, "This enquiry was already submitted with different details. Start a new enquiry.");
      return data.requestId;
    }
    await budget(tx, db, request, "enquiry", now);
    tx.create(lead, leadRecord(data, now));
    tx.create(receipt, { fingerprint, createdAt: now });
    tx.create(db.collection("agencyAudit").doc(), { action: "lead.received", actorId: "public-website",
      actorRole: "visitor", tenantId: "pincode", entityId: data.requestId, at: now, origin: "public-website" });
    return data.requestId;
  });
}
export async function reserveChat(request: Request) {
  const db = agencyDb();
  await db.runTransaction(async tx => budget(tx, db, request, "chat", Date.now()));
}
