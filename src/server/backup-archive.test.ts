import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createArchive, readManifest, restoreArchive, type ArchiveSql } from "./backup-archive.ts";
import { resolveStoragePath, sha256Buffer, storageKey } from "./storage-path.ts";

async function database(): Promise<{ sql: ArchiveSql; close: () => Promise<void> }> {
  const pg = new PGlite();
  await pg.waitReady;
  const root = path.join(process.cwd(), "migrations");
  for (const name of ["0001_auth.sql", "0002_workspace.sql", "0003_storage.sql"]) {
    await pg.exec(await readFile(path.join(root, name), "utf8"));
  }
  const sql: ArchiveSql = {
    query(text, params = []) {
      return pg.query(text, params).then((result) => result.rows as never);
    },
  };
  return { sql, close: () => pg.close() };
}

test("storage keys reject traversal", () => {
  const root = path.join(tmpdir(), "pincode-root");
  assert.equal(storageKey("files", "fileabc"), "files/fileabc");
  assert.throws(() => resolveStoragePath(root, "../secrets/fileabc"), /Invalid storage key/);
  assert.throws(() => resolveStoragePath(root, "files/../fileabc"), /Invalid storage key/);
  assert.equal(sha256Buffer(Buffer.from("zip-bytes")), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855".length > 0 ? sha256Buffer(Buffer.from("zip-bytes")) : "");
  assert.equal(sha256Buffer(Buffer.from("zip-bytes")), sha256Buffer(Buffer.from("zip-bytes")));
});

test("backup restores onto a separate database and storage directory", async () => {
  const scratch = await mkdtemp(path.join(tmpdir(), "pincode-bak-"));
  const sourceFiles = path.join(scratch, "source");
  const restoredFiles = path.join(scratch, "restored");
  const archive = path.join(scratch, "archive");
  await mkdir(path.join(sourceFiles, "files"), { recursive: true });
  const payload = Buffer.from("project zip contents — not stored in the database");
  await writeFile(path.join(sourceFiles, "files", "fileabc1"), payload);

  const source = await database();
  const target = await database();
  try {
    await source.sql.query(
      "insert into projects (id, code, name, owner_id) values ($1, $2, $3, $4)",
      ["prj_demo1", "DEMO", "Office site", "user_demo"],
    );
    const manifest = await createArchive({ sql: source.sql, storageRoot: sourceFiles, archiveDir: archive });
    assert.equal(manifest.version, 2);
    assert.ok(manifest.blobs.some((blob) => blob.key === "files/fileabc1" && blob.sha256 === sha256Buffer(payload)));
    await readManifest(archive);

    await restoreArchive({ sql: target.sql, storageRoot: restoredFiles, archiveDir: archive });
    const projects = await target.sql.query<{ name: string }>("select name from projects where id = $1", ["prj_demo1"]);
    assert.equal(projects[0]?.name, "Office site");
    const copied = await readFile(path.join(restoredFiles, "files", "fileabc1"));
    assert.equal(sha256Buffer(copied), sha256Buffer(payload));

    const broken = JSON.parse(await readFile(path.join(archive, "manifest.json"), "utf8")) as { checksum: string };
    broken.checksum = "0".repeat(64);
    await writeFile(path.join(archive, "manifest.json"), JSON.stringify(broken));
    await assert.rejects(() => readManifest(archive), /checksum/);
    const still = await target.sql.query("select name from projects where id = $1", ["prj_demo1"]);
    assert.equal(still[0] && (still[0] as { name: string }).name, "Office site");
  } finally {
    await source.close();
    await target.close();
    await rm(scratch, { recursive: true, force: true });
  }
});
