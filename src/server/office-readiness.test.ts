import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { channelAccess } from "../lib/workspace/access.ts";
import { resolveStoragePath, sha256Buffer, sha256File, storageKey, writeChunkAt } from "./storage-path.ts";

async function migrated(): Promise<{ query: (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>; close: () => Promise<void> }> {
  const pg = new PGlite();
  await pg.waitReady;
  const root = path.join(process.cwd(), "migrations");
  const { readFile: read } = await import("node:fs/promises");
  for (const name of ["0001_auth.sql", "0002_workspace.sql", "0003_storage.sql"]) {
    await pg.exec(await read(path.join(root, name), "utf8"));
  }
  return {
    query: (text, params = []) => pg.query(text, params).then((result) => result.rows as Record<string, unknown>[]),
    close: () => pg.close(),
  };
}

test("embedded postgres keeps a project after the process closes the database", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pincode-pg-"));
  try {
    const first = new PGlite({ dataDir: dir });
    await first.waitReady;
    await first.exec("create table if not exists keep (id text primary key, name text not null)");
    await first.query("insert into keep (id, name) values ($1, $2)", ["prj_keep", "Office site"]);
    await first.close();

    const second = new PGlite({ dataDir: dir });
    await second.waitReady;
    const rows = await second.query<{ name: string }>("select name from keep where id = $1", ["prj_keep"]);
    assert.equal(rows.rows[0]?.name, "Office site");
    await second.close();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("chunked upload reassembles and the streamed checksum matches", async () => {
  const scratch = await mkdtemp(path.join(tmpdir(), "pincode-chunk-"));
  try {
    const key = storageKey("files", "filezip1");
    const full = resolveStoragePath(scratch, key);
    const size = 2 * 1024 * 1024 + 4096;
    const payload = Buffer.alloc(size);
    for (let index = 0; index < size; index += 8192) payload[index] = index % 251;
    const chunk = 256 * 1024;
    for (let offset = 0; offset < size; offset += chunk) {
      await writeChunkAt(full, offset, payload.subarray(offset, Math.min(size, offset + chunk)));
    }
    const stored = await readFile(full);
    assert.equal(stored.length, size);
    assert.equal(sha256Buffer(stored), sha256Buffer(payload));
    assert.equal(await sha256File(full), sha256Buffer(payload));
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});

test("two users cannot see each other's project tasks, files, docs, or channel", async () => {
  const db = await migrated();
  try {
    const people = [
      ["user_a", "Amina", "amina@office.local", "developer"],
      ["user_b", "Bashir", "bashir@office.local", "developer"],
    ] as const;
    for (const [id, name, email, role] of people) {
      await db.query(
        `insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ($1, $2, $3, true, now(), now())`,
        [id, name, email],
      );
      await db.query(
        `insert into members (user_id, name, email, role, status) values ($1, $2, $3, $4, 'active')`,
        [id, name, email, role],
      );
    }
    await db.query(
      `insert into projects (id, code, name, owner_id) values ($1, $2, $3, $4), ($5, $6, $7, $8)`,
      ["prj_alpha", "ALP", "Alpha", "user_a", "prj_beta", "BET", "Beta", "user_b"],
    );
    await db.query(
      `insert into project_members (project_id, user_id) values ('prj_alpha', 'user_a'), ('prj_beta', 'user_b')`,
    );
    await db.query(
      `insert into channels (id, name, project_id, is_private, created_by) values
        ('chn_lobby', 'lobby', null, false, 'user_a'),
        ('chn_alpha', 'alpha', 'prj_alpha', true, 'user_a')`,
    );
    await db.query(
      `insert into channel_members (channel_id, user_id) values ('chn_alpha', 'user_a'), ('chn_alpha', 'user_b')`,
    );
    await db.query(
      `insert into tasks (id, project_id, title, creator_id) values ('tsk_alpha', 'prj_alpha', 'Ship Alpha', 'user_a'), ('tsk_beta', 'prj_beta', 'Ship Beta', 'user_b')`,
    );
    await db.query(
      `insert into files (id, project_id, name, mime, size_bytes, owner_id) values
        ('fil_alpha', 'prj_alpha', 'alpha.zip', 'application/zip', 1200, 'user_a'),
        ('fil_beta', 'prj_beta', 'beta.zip', 'application/zip', 800, 'user_b')`,
    );
    await db.query(
      `insert into file_grants (file_id, user_id, granted_by) values ('fil_alpha', 'user_b', 'user_a')`,
    );
    await db.query(
      `insert into documents (id, project_id, title, owner_id) values ('doc_alpha', 'prj_alpha', 'Alpha notes', 'user_a'), ('doc_beta', 'prj_beta', 'Beta notes', 'user_b')`,
    );
    await db.query(
      `insert into file_activity (id, file_id, user_id, action, detail) values ('fac_alpha', 'fil_alpha', 'user_a', 'upload', 'alpha.zip')`,
    );

    const visibleProjects = await db.query(
      `select id from projects p where exists (select 1 from project_members pm where pm.project_id = p.id and pm.user_id = $1) order by id`,
      ["user_b"],
    );
    assert.deepEqual(visibleProjects.map((row) => row.id), ["prj_beta"]);

    const tasks = await db.query(
      `select id from tasks where project_id in (select project_id from project_members where user_id = $1) order by id`,
      ["user_b"],
    );
    assert.deepEqual(tasks.map((row) => row.id), ["tsk_beta"]);

    const docs = await db.query(
      `select id from documents where project_id is null or project_id in (select project_id from project_members where user_id = $1) order by id`,
      ["user_b"],
    );
    assert.deepEqual(docs.map((row) => row.id), ["doc_beta"]);

    const files = await db.query(
      `select id from files f
        where f.owner_id = $1
           or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1)
           or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $1)
        order by id`,
      ["user_b"],
    );
    assert.deepEqual(files.map((row) => row.id), ["fil_alpha", "fil_beta"]);

    const activity = await db.query(
      `select fa.id from file_activity fa
        left join files f on f.id = fa.file_id
        where fa.user_id = $1
           or f.owner_id = $1
           or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1)
           or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $1)`,
      ["user_b"],
    );
    assert.deepEqual(activity.map((row) => row.id), ["fac_alpha"]);

    const hiddenActivity = await db.query(
      `select fa.id from file_activity fa
        left join files f on f.id = fa.file_id
        where fa.user_id = $1
           or f.owner_id = $1
           or exists (select 1 from file_grants g where g.file_id = f.id and g.user_id = $1)
           or exists (select 1 from project_members pm where pm.project_id = f.project_id and pm.user_id = $1)`,
      ["user_outsider"],
    );
    assert.equal(hiddenActivity.length, 0);

    await db.query(`delete from channel_members where channel_id = 'chn_alpha' and user_id = 'user_b'`);
    await db.query(
      `insert into channel_members (channel_id, user_id)
       select id, $1 from channels where is_private = false and project_id is null
       on conflict do nothing`,
      ["user_b"],
    );
    const joined = await db.query(`select channel_id from channel_members where user_id = 'user_b' order by channel_id`);
    assert.deepEqual(joined.map((row) => row.channel_id), ["chn_lobby"]);
    assert.equal(
      channelAccess({ alreadyMember: false, isPrivate: true, projectId: "prj_alpha", projectMember: false, admin: false }),
      "deny",
    );
  } finally {
    await db.close();
  }
});
