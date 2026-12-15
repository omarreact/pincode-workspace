export type DeploymentMode = "preview" | "hosted" | "lan";
export type StorageDriver = "filesystem" | "database";

export const DEFAULT_FS_UPLOAD_BYTES = 500 * 1024 * 1024;
export const HOSTED_DB_UPLOAD_BYTES = 25 * 1024 * 1024;
const ABSOLUTE_FS_CAP = 2 * 1024 * 1024 * 1024 - 1;

export function resolveDeploymentMode(input: { explicit?: string; hasDatabaseUrl: boolean }): DeploymentMode {
  const explicit = (input.explicit ?? "").trim().toLowerCase();
  if (explicit === "lan" || explicit === "hosted" || explicit === "preview") return explicit;
  return input.hasDatabaseUrl ? "hosted" : "preview";
}

/** LAN must not silently start on an in-memory database. */
export function assertPersistentDatabase(input: { mode: string; databaseUrl?: string }): void {
  const mode = resolveDeploymentMode({
    explicit: input.mode,
    hasDatabaseUrl: Boolean(input.databaseUrl?.trim()),
  });
  if (mode === "lan" && !input.databaseUrl?.trim()) {
    throw new Error(
      "LAN deployment refuses the in-memory database. Set DATABASE_URL to the office PostgreSQL service.",
    );
  }
}

export function resolveStorageDriver(input: {
  mode: DeploymentMode;
  vercel?: string;
  storageDriver?: string;
}): StorageDriver {
  const explicit = (input.storageDriver ?? "").trim().toLowerCase();
  if (explicit === "filesystem" || explicit === "database") return explicit;
  if (input.mode === "lan") return "filesystem";
  if (input.vercel === "1") return "database";
  return "filesystem";
}

export function maxUploadBytes(input: { driver: StorageDriver; configured?: number }): number {
  const cap = input.driver === "filesystem" ? DEFAULT_FS_UPLOAD_BYTES : HOSTED_DB_UPLOAD_BYTES;
  const configured = input.configured && input.configured > 0 ? Math.floor(input.configured) : cap;
  const ceiling = input.driver === "filesystem" ? ABSOLUTE_FS_CAP : HOSTED_DB_UPLOAD_BYTES;
  return Math.max(1, Math.min(configured, ceiling));
}

export function isPrivateLanHost(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "").split("%")[0]?.toLowerCase() ?? "";
  if (value === "localhost" || value === "127.0.0.1" || value === "::1") return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(value)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(value)) return true;
  const match = /^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(value);
  if (!match) return false;
  const second = Number(match[1]);
  return second >= 16 && second <= 31;
}

export function parseOriginList(raw: string | undefined): string[] {
  if (!raw) return [];
  const origins: string[] = [];
  for (const part of raw.split(",")) {
    const origin = part.trim().replace(/\/$/, "");
    if (!/^https?:\/\/[A-Za-z0-9.\-:[\]]+$/.test(origin)) continue;
    origins.push(origin);
  }
  return origins;
}

/** LAN sign-up: the first account is workspace setup. Later accounts need an unused invite. */
export function lanSignupAllowed(input: { mode: string; memberCount: number; hasInvite: boolean }): boolean {
  if (input.mode !== "lan") return true;
  if (input.memberCount <= 0) return true;
  return input.hasInvite;
}

export function lanOrigins(input: { mode: DeploymentMode; configured?: string }): string[] {
  const configured = parseOriginList(input.configured);
  if (input.mode !== "lan") return configured;
  const office = ["http://192.168.1.8", "http://192.168.1.8:80", "http://192.168.1.8:8080"];
  return [...new Set([...office, ...configured])];
}

export function assertInsecureLanAllowed(input: { enabled: boolean; baseUrl?: string }): void {
  if (!input.enabled) return;
  const base = input.baseUrl?.trim() || "http://192.168.1.8";
  let host = "";
  try {
    host = new URL(base).hostname;
  } catch {
    throw new Error("AUTH_INSECURE_LAN requires BETTER_AUTH_URL to be a private LAN address.");
  }
  if (!isPrivateLanHost(host)) {
    throw new Error("AUTH_INSECURE_LAN is only allowed when BETTER_AUTH_URL is a private LAN host.");
  }
}

export type LoadFailure = "unauthorized" | "database" | "failed";

export function classifyLoadError(message: string): LoadFailure {
  const text = message.toLowerCase();
  if (text.includes("unauthorized") || text.includes("sign in") || text.includes("sign-in")) return "unauthorized";
  if (
    text.includes("econnrefused") ||
    text.includes("database") ||
    text.includes("connect") ||
    text.includes("pglite") ||
    text.includes("timeout") ||
    text.includes("enotfound") ||
    text.includes("the database")
  ) {
    return "database";
  }
  return "failed";
}

export function readDeployment(env: Record<string, string | undefined> = process.env) {
  const mode = resolveDeploymentMode({
    explicit: env.DEPLOYMENT_MODE,
    hasDatabaseUrl: Boolean(env.DATABASE_URL?.trim()),
  });
  const driver = resolveStorageDriver({
    mode,
    vercel: env.VERCEL,
    storageDriver: env.STORAGE_DRIVER,
  });
  const configured = Number(env.MAX_UPLOAD_BYTES);
  return {
    mode,
    driver,
    persistentDatabase: mode !== "preview" || Boolean(env.PGLITE_DATA_DIR?.trim()),
    uploadBytes: maxUploadBytes({
      driver,
      configured: Number.isFinite(configured) && configured > 0 ? configured : undefined,
    }),
  };
}
