type Contact = {
  id: string; email: string; phone?: string; whatsapp?: string; preferredContact?: string;
  service?: string; priority?: string; timeline?: string; source: string; createdAt?: number;
};
function dialNumber(value = "") {
  const digits = value.replace(/\D/g, "");
  if (!/^[0-9]{7,15}$/.test(digits)) return "";
  return /^01[3-9][0-9]{8}$/.test(digits) ? "88" + digits : digits;
}
export default function LeadContactDetails({ lead }: { lead: Contact }) {
  if (lead.source !== "public-website") return null;
  const phone = dialNumber(lead.phone), whatsapp = dialNumber(lead.whatsapp);
  const link = "inline-flex min-h-10 items-center rounded-lg border border-[#cbded2] bg-white px-3 py-2 text-xs font-semibold text-[#0d4033]";
  return <div className="mt-3 space-y-3 rounded-xl bg-[#f0f7f2] p-3">
    <div className="flex flex-wrap gap-2 text-xs text-[#24583e]">
      <strong>Website enquiry</strong><span>· {lead.service}</span>
      {lead.createdAt && <time dateTime={new Date(lead.createdAt).toISOString()}>{new Date(lead.createdAt).toLocaleString()}</time>}
    </div>
    <p className="text-xs text-[#52665c]">{[lead.priority, lead.timeline].filter(Boolean).join(" · ")}</p>
    <p className="text-xs text-[#52665c]">Preferred contact: <strong>{lead.preferredContact || "email"}</strong></p>
    <div className="flex flex-wrap gap-2">
      <a className={link} href={`mailto:${lead.email}?subject=${encodeURIComponent("Your PINCODE IT service enquiry")}`}>Email {lead.email}</a>
      {phone && <a className={link} href={`tel:+${phone}`}>Call {lead.phone}</a>}
      {whatsapp && <a className={link} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp {lead.whatsapp} ↗</a>}
    </div>
    <p className="break-all text-[10px] text-[#66766d]">Reference: {lead.id}</p>
  </div>;
}
