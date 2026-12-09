# Backup and restore

Backups are not stored only inside the database they protect.

Two copies exist:

1. **App archive** — Admin → Backups, or the daily job when `DEPLOYMENT_MODE=lan`. The archive is a folder under `D:\PINCODE-IT-DATA\backups\<id>` with table JSON, file bytes, and a SHA-256 manifest. The database row only points at that folder.
2. **PostgreSQL custom dump** — `backup-workspace.bat` runs `pg_dump` and writes `D:\PINCODE-IT-DATA\backups\postgres-<stamp>.dump`.

The app also keeps a pre-restore safety archive. If a restore fails, it tries to put that safety copy back.

Retention follows Admin → General settings (1–90). Safety snapshots are not deleted by that count.

## Check an app archive

Each `manifest.json` has a checksum. Restore refuses the archive when a table or file hash does not match.

## Restore the database dump onto a clean database

1. Stop people using the site.
2. Run `restore-workspace.bat D:\PINCODE-IT-DATA\backups\postgres-YYYYMMDD-HHMMSS.dump`.
3. Confirm `D:\PINCODE-IT-DATA\files` and the other storage folders match the same moment as the dump. Copy them from your external disk if you saved them.
4. Start the app and sign in.

## Restore from the app

Admin → Backups → type the workspace name → Restore.

That reloads rows and copies file bytes back into the data directory. Test a restore on a **second** machine or a second compose project before you need it in production. Point that test at an empty Postgres volume and an empty data folder. Do not point a test restore at the live `D:\PINCODE-IT-DATA` tree.

## What a restart must keep

- Docker volume `pgdata` (accounts, projects, chat, tasks)
- `D:\PINCODE-IT-DATA` (uploaded files and backup archives)

Deleting either one loses that half of the workspace.
