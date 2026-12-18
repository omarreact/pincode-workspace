// Ported admin tests read source files by their admin path. Map those paths to where the code lives now.
import { readFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);

export function teamPath(adminPath) {
  let m;
  if ((m = adminPath.match(/^app\/api\/(.+)\/route\.ts$/))) return `src/server/infra/routes/${m[1].replace(/\//g, "-")}.ts`;
  if (adminPath === "lib/client/api.ts") return "src/lib/infra/client-api.ts";
  if ((m = adminPath.match(/^lib\/(.+)$/))) return `src/server/infra/${m[1]}`;
  if ((m = adminPath.match(/^components\/(.+)$/))) return `src/components/infra/${m[1]}`;
  if ((m = adminPath.match(/^hooks\/(.+)$/))) return `src/components/infra/hooks/${m[1]}`;
  return adminPath;
}

export const file = (adminPath) => readFileSync(new URL(teamPath(adminPath), root), "utf8");
export const lib = (rel) => new URL(`src/server/infra/${rel}`, root).href;
