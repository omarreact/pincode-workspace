const managedDomains = [
  "pincodeit.com",
  "admin.pincodeit.com",
  "landbd.pincodeit.com",
  "pinflix.pincodeit.com",
] as const;
const types = ["A", "AAAA", "CNAME", "MX", "NS"] as const;
export type DnsRecord = { type: string; name: string; content: string; ttl: number };
export type DnsInspection = { domain: string; checkedAt: string; records: DnsRecord[]; errors: string[]; };

export async function inspectDns(domain: string): Promise<DnsInspection> {
  if (!managedDomains.some(item => item === domain)) throw new Error("Unsupported domain");
  const checks = await Promise.all(types.map(async type => {
    try {
      const endpoint = new URL("https://cloudflare-dns.com/dns-query");
      endpoint.searchParams.set("name", domain);
      endpoint.searchParams.set("type", type);
      const response = await fetch(endpoint, {
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5500),
        headers: { Accept: "application/dns-json" },
      });
      if (!response.ok) throw new Error("Resolver unavailable");
      const body: unknown = await response.json();
      if (!body || typeof body !== "object" || !("Answer" in body)) return { records: [], error: null };
      const answers = (body as { Answer?: unknown }).Answer;
      if (!Array.isArray(answers)) return { records: [], error: null };
      const records = answers.filter(item => item && typeof item === "object").slice(0, 24)
        .map(item => {
          const record = item as Record<string, unknown>;
          const typeNumber = Number(record.type);
          const recordType = ({ 1: "A", 28: "AAAA", 5: "CNAME", 15: "MX", 2: "NS" } as Record<number, string>)[typeNumber] || type;
          return {
            type: recordType,
            name: String(record.name || "").slice(0, 253),
            content: String(record.data || "").slice(0, 512),
            ttl: Number(record.TTL) || 0,
          };
        });
      return { records, error: null };
    } catch {
      return { records: [] as DnsRecord[], error: type + " lookup unavailable" };
    }
  }));
  const records = checks.flatMap(item => item.records);
  return {
    domain, checkedAt: new Date().toISOString(), records,
    errors: checks.flatMap(item => item.error ? [item.error] : []),
  };
}
