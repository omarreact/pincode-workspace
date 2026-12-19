// The owner retired the old Firebase staff/client portals (19 Dec 2026). Nothing in the workspace may
// send people back to them, and new Agency invitations (whose accept page was a portal page) stay off.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../../", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");

test("issuing an Agency invitation is retired; revoke and list remain", () => {
  const src = read("src/server/infra/routes/agency-invitations.ts");
  assert.match(src, /data\.action === "issue"\)\s*throw new AgencyError\(410, "retired"/);
  assert.doesNotMatch(src, /inviteUrl|LEGACY_ADMIN_ORIGIN|admin\.pincodeit\.com|randomBytes/);
  assert.match(src, /status: "revoked"/);
  assert.match(src, /export async function GET/);
  const ui = read("src/components/infra/agency/InvitationManager.tsx");
  assert.doesNotMatch(ui, /action:"issue"|Generate invitation/);
  assert.match(ui, /action:"revoke"/);
});

test("no workspace page links to the old portals", () => {
  for (const path of ["src/views/infra/agency-os.tsx", "src/components/infra/agency/ProjectWorkspace.tsx"]) {
    assert.doesNotMatch(read(path), /href="https:\/\/admin\.pincodeit\.com|still on the old admin app/, path);
  }
  assert.doesNotMatch(read(".env.example"), /LEGACY_ADMIN_ORIGIN/);
});
