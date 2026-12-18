# Nightly SQL copy on the cPanel server

The workspace keeps running on Vercel with its live PostgreSQL database (Neon). Once a night, the cPanel
server (EBNHost, `bdix10`, account `akogsfas`) downloads a copy of the data as a MySQL/MariaDB `.sql` file,
loads it into a MariaDB database, and keeps the dated files.

Why this way round: the cPanel server has MariaDB but no PostgreSQL, and its Imunify360 protection refuses
requests coming from cloud servers such as Vercel. So the cPanel server starts the connection itself.
Outgoing HTTPS from cPanel is normally allowed.

## What you get

- A MariaDB database (for example `akogsfas_workspace`) with one table per workspace table, browsable in
  **cPanel > phpMyAdmin**. The table `_pincode_export` shows the time of the copy and the row count per table.
- `backups/pincode-workspace-<date>.sql.gz` files, kept for 14 days (adjustable), also covered by JetBackup.

## What it is not

- **Read-only and up to a day old.** Edits made in phpMyAdmin never reach the workspace, and the next copy
  overwrites them.
- **Not a full backup.** Left out on purpose:
  - passwords and the `password` column of sign-in accounts
  - sign-in sessions and tokens
  - two-factor secrets
  - saved integration keys
  - dashboard tokens
  - invite codes and file-share links
  - file contents stored as bytes
  - short-lived tables (typing, call and Nearby signalling, upload buffers)

  The workspace's own backup (Admin > Backups) is still the one to restore from.
- Values are converted for MariaDB:
  - times are in UTC
  - JSON and lists are stored as text
  - yes/no values become 1/0

## Setup (one time, about 15 minutes)

1. **Vercel** (pincode-workspace project, Production): add `SQL_EXPORT_ENABLED` = `true` and redeploy.
   Without it the export answers 404.
2. **Token**: sign in to the workspace as a **Super Admin**, open **Settings > Dashboard tokens**, and create
   a **Read only** token named "cPanel SQL copy" for **90 days**. Copy it; it is shown once.
3. **Database** in cPanel > **Manage My Databases**:
   1. Create the database `workspace`. cPanel names it `akogsfas_workspace`.
   2. Create the user `wscopy` with a strong password. cPanel names it `akogsfas_wscopy`.
   3. Add the user to the database with **ALL PRIVILEGES**.
4. **Files** in cPanel > **File Manager**:
   1. Create the folder `/home/akogsfas/pincode-sql-copy`. This is **outside** `public_html`, so the web
      can't reach it.
   2. Upload `deploy/cpanel-sql-copy/copy.php` into it.
   3. Upload `config.example.php` and rename it `config.php`.
   4. Edit `config.php`: paste the token, the database name, the user and the password.
   5. Set the permissions of `config.php` to `600`.
5. **Test once**: in cPanel > **Terminal**, run:

   ```bash
   /usr/local/bin/php /home/akogsfas/pincode-sql-copy/copy.php
   ```

   If it prints nothing, it worked. Open phpMyAdmin and look at `_pincode_export`. If there is no Terminal,
   do step 6 with a time a few minutes ahead and wait for it to run.
6. **Cron** in cPanel > **Cron Jobs**:
   1. Set **Cron Email** to your address.
   2. Add a job for 02:30 every day. In the cron fields, minute = `30` and hour = `20`, because the server
      clock is probably UTC (20:30 UTC is 02:30 in Dhaka).
   3. Use this command:

      ```bash
      /usr/local/bin/php /home/akogsfas/pincode-sql-copy/copy.php
      ```

   The job prints nothing when it works, so you only get an e-mail when something needs attention.

## Every 90 days

The token expires after at most 90 days. When it does, the cron e-mail says *"The token is wrong, revoked or
expired"*. When that happens:

1. Create a new token in Settings.
2. Paste it into `config.php`.
3. Revoke the old token.

## Messages and what to do

| Message | Meaning |
| --- | --- |
| `refused the export (404)` | `SQL_EXPORT_ENABLED=true` is missing in Vercel |
| `refused the export (401)` | token wrong, revoked or expired: make a new one |
| `refused the export (403)` | the token's owner is no longer an active Super Admin |
| `incomplete (no end marker)` / `damaged (checksum mismatch)` | the download broke off; nothing was changed; the next run retries |
| `Cannot connect to MariaDB database` | check the database name, user, password and privileges in `config.php` |
| `MariaDB error … on line N` | the copy stopped partway; tables after that point are missing until the next good run. Send the log line to your developer |
| `Another copy is still running` | a previous run has not finished |

Each run adds one line to `pincode-sql-copy/logs/copy.log`. That line holds the size, the statement count
and the duration, never any values.

## Security

- The export address is off unless `SQL_EXPORT_ENABLED=true`.
- It needs a dashboard token whose owner is an **active Super Admin** at the moment of the request.
- It sends no CORS headers, so a web page on another site cannot read it.
- Every export is written to the workspace security audit log (`audit_logs`, action `sql_export`).
- The file is checked end-to-end (SHA-256) before the database is touched.
- `copy.php` refuses to run from the web.
- Keep the `pincode-sql-copy` folder outside `public_html`, and never commit `config.php`.

## Files

- `src/lib/sql-export/mysql-dump.ts`: the PostgreSQL to MariaDB conversion and the excluded tables and
  columns (tested in `mysql-dump.test.ts`).
- `src/server/sql-export.server.ts`, `src/routes/api/export/mysql.ts`: the export address.
- `deploy/cpanel-sql-copy/copy.php`, `config.example.php`: the cPanel side (PHP 8.0 or newer, with mysqli,
  curl and zlib, which cPanel PHP includes by default).
