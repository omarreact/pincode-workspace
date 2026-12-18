/**
 * Pure validation helpers for the hosting control surface.
 * Server endpoints must still authenticate the actor and independently gate writes.
 */
export function validHost(host: string): boolean {
  const labels = host.split(".");
  return host.length >= 4 && host.length <= 253 &&
    labels.length >= 2 &&
    labels.every(label => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label)) &&
    !labels.every(label => /^\d+$/.test(label)) &&
    !["local", "localhost", "internal", "invalid"].includes(labels[labels.length - 1].toLowerCase());
}

export function validAccount(value: string): boolean {
  return /^[a-z][a-z0-9_]{0,15}$/.test(value);
}

export function allowedRoots(value: string | undefined): string[] {
  const input = value || "public_html";
  return Array.from(new Set(input.split(",").map(x => x.trim()).filter(x =>
    x.length > 0 && x.length <= 100 && x.split("/").every(part =>
      /^[a-zA-Z0-9_.-]+$/.test(part) && part !== "." && part !== ".."))));
}

/**
 * No absolute paths, traversal, URL encodings, backslashes or account-private directories.
 * Each root is configured server-side after verifying its cPanel document-root mapping.
 */
export function safeSitePath(path: string, roots: string[]): string | null {
  if (!path || path.length > 500 || path.includes("%") || path.includes("\\") ||
      path.startsWith("/") || path.includes("//") ||
      // Rejecting control characters is the intent of this regex.
      // eslint-disable-next-line no-control-regex
      /[\x00-\x1f:]/.test(path)) return null;
  const segments = path.split("/");
  if (segments.some(part => !part || part === "." || part === ".." ||
      !/^[a-zA-Z0-9_.-]+$/.test(part))) return null;
  return roots.some(root => path === root || path.startsWith(root + "/")) ? path : null;
}

export function validDatabase(name: string, account: string): boolean {
  return name.length <= 64 && /^[a-zA-Z0-9_]+$/.test(name) &&
    name.startsWith(account + "_") && name.length > account.length + 1;
}

export function deletionConfirmation(name: string): string {
  return "DELETE " + name;
}
