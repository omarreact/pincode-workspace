# cPanel file storage

Files uploaded in the workspace are kept on the cPanel server instead of the Neon database.

- API: `index.php` + `.htaccess`, document root of `pincode-api.akogs-fashion.com`.
- Files and `config.php` live in `/home/akogsfas/pincode-storage` (outside the web folder). The `files` and `tmp` folders are created automatically on first upload. Permissions: folder 700, `config.php` 600.
- Vercel env: `CPANEL_STORAGE_URL` (https base URL) and `CPANEL_STORAGE_SECRET` (same value as `secret` in `config.php`).
- Every call carries a 2-minute HMAC token signed by the workspace (`src/server/cpanel-storage.server.ts`).
- If the cPanel server cannot be reached when saving, the workspace falls back to storing the file in the database.
- Files already stored in the database or on disk stay where they are and keep working.
- Not covered by the workspace backup: back up `/home/akogsfas/pincode-storage` with cPanel Backup / JetBackup.
