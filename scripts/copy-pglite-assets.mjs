/**
 * Nitro inlines @electric-sql/pglite and then loads pglite.wasm / pglite.data /
 * initdb.wasm beside that chunk. Copy them into every server bundle that exists.
 */
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const sourceDir = join(process.cwd(), "node_modules/@electric-sql/pglite/dist");
const files = ["pglite.wasm", "pglite.data", "initdb.wasm"];
const destinations = [
  join(process.cwd(), ".vercel/output/functions/__server.func/_libs"),
  join(process.cwd(), ".output/server/_libs"),
];

let copied = 0;
for (const destination of destinations) {
  if (!existsSync(destination)) continue;
  for (const file of files) {
    copyFileSync(join(sourceDir, file), join(destination, file));
    copied += 1;
  }
}

if (copied === 0) {
  console.error("[pglite] no server bundle directory found; assets were not copied");
  process.exit(1);
}
console.log(`[pglite] copied ${copied} runtime files`);
