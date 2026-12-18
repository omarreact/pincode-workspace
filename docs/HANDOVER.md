# Handover: PINCODE IT Team Workspace

Written 2026-12-16 for the next builder (Grok). Read `AGENTS.md` first; it still governs the sandbox. This file is the state of the work and what is left.

**Product:** https://team.pincodeit.com (TanStack Start, React 19, Vite, Nitro on Vercel, Neon Postgres, Better Auth). Repo `omarreact/pincode-workspace`, Vercel project `pincode-workspace`.
**Owner:** a website designer in Dhaka (UTC+6). Writes English with some Bangla; answer in the language they write in.

## Standing rules from the owner

- **No pull requests.** Commit and push straight to `main`; it auto-deploys. Stage explicit paths, never a blind `git add -A`.
- Before every push run `npx tsc --noEmit`, `npx eslint <changed files>` and `npx vite build` (all must pass). `npm test` has 9 old unrelated failures; the suites `deploy-policy`, `pure` and `backup-archive` pass.
- `src/routeTree.gen.ts` is tracked. After adding a route file run `npx vite build` and commit the regenerated tree. Do not `git checkout` it after such a build.
- Never put API keys, tokens or passwords in chat, code or `.env`. Provider keys are pasted by the owner on **Admin → Integrations** (stored encrypted). Never complete CAPTCHAs or bypass bot checks.
- Do not touch the protected platform files listed in `AGENTS.md` (`public/__grok/`, `server/`, `scripts/grok-pwa-*`, `grokPwaPlugin()`, `<PreviewHostBridge />`, the branding injector). Use `npm install` (never `-D`). Keep `startup.sh`. No `og:*` tags in `__root.tsx`.
- Never commit the two-user QA hack (marker `QA-TEMP`) or a temporary `src/routes/api/qa-seed.ts`.

## Local test routine

`VITE_AUTH_ENABLED=false npx vite dev --port 5199` makes `requireUserId()` return the shared `dev-user`. A throwaway `/api/qa-seed` route can insert `dev-user` into `"user"` and `members` (role `super_admin`). Delete it and `.data/` afterwards. Playwright scripts used so far lived in `/tmp/phone/` (not in the repo).

## Done and live

Login and security, Turnstile, two-factor, Help, profile, notepad, Bangla fonts, preloader, welcome package, Resend mail, official `name@pincodeit.com` addresses, Nearby Share (with resume after a dropped connection, pairing code, QR), WhatsApp-style chat, WebRTC meetings (full-screen room), admin Licenses, per-member Google Drive, PWA, Settings, role permission matrix, encrypted Integrations, trash, mint-glass dashboard, ID card, joining letter, Branding page, six WordPress theme projects with resources, chunked uploads and Range downloads.

Recent work (commits `70e75e6` to `620a37d`):

- **Profile pictures everywhere:** shared `UserAvatar` now used on dashboard activity and assignments, team list, workload, member page, task table and board, task comments, project members.
- **Native app backend** (for the separate repo `omarreact/PINCODE-IT-WORKSPACE`, Capacitor Android and Electron Windows shells): `/api/native/push/register-device-token`, `/api/native/push/unregister`, `/api/native/shell-version`, `/.well-known/assetlinks.json`, unread-badge and meeting bridge in `src/lib/native-bridge.ts`, `/meetings/new` redirect. Migration `0018_device_tokens.sql`.
- **Hosting (cPanel) control:** `src/server/cpanel.server.ts`, `src/views/hosting.tsx`, route `/admin/hosting`, migration `0019_hosting_access.sql`. One allow-list of cPanel actions (domains, databases, email, FTP, files, cron, redirects, backups, WordPress install). Super Admins always have full access; other members get `view` or `manage` from the "Who can use this" tab. Deletes need a confirmation. Manage actions are written to the audit log without passwords or file contents. Keys on Integrations: `CPANEL_HOST`, `CPANEL_USER`, `CPANEL_API_TOKEN`.

## Open problem: cPanel is blocked by the host's bot check

Calling the cPanel API from Vercel returns an HTML page, "One moment, please... Loader ... your request is being verified", from the host's Imunify360 protection. Tried `cpanel.akogs-fashion.com`, `akogs-fashion.com` and the real server name `bdix10.ebnserver.com`: all give the same challenge, so it is server-wide and no host name avoids it. Account `akogsfas`, server `bdix10`, Softaculous is installed. **Do not try to bypass or switch off that check.** The owner was told to ask hosting support to exempt API calls (`/execute/` and `/json-api/` on port 2083) for the account.

**SSH path now implemented (2026-12-17):**  
If `CPANEL_SSH_PRIVATE_KEY` is saved on Integrations (and the matching public key is authorized in cPanel → SSH Access), all `uapi` calls run over SSH instead of HTTPS. `api2` calls still need the HTTPS token or host exemption. Test button reports "Connected via SSH" when the key works.

Options that remain:
1. Wait for the host to exempt the API calls, then press **Test** on Integrations. The Hosting code has never run against a live cPanel, so expect small fixes (Cron, Redirects and the WordPress unzip steps are the likeliest).
2. Use the SSH path above (recommended while the bot check remains). Owner must authorize a public key in cPanel SSH Access and paste only the private key on Integrations.
3. Add a Softaculous install path to the WordPress tab (not yet coded).

The owner also shared an SSH key pair in chat (named `chatgpt-codex-full-access`, passphrase-protected); they were told to delete that key in cPanel and never to paste keys in chat. If SSH is used, a new key pair must go on Integrations only.

The owner's old cPanel API token was pasted in chat and must be revoked; a new one should only be pasted on Integrations.

## Progress on open items (2026-12-17)

- Activity avatars: pushed to main (`012a7f1`). Project Activity tab and Files activity now show `UserAvatar`.
- SSH-based cPanel: implemented. Save `CPANEL_SSH_PRIVATE_KEY` (and optional passphrase) on Integrations. `uapi` calls use SSH when the key is present. Test reports "Connected via SSH".
- Softaculous: path added (2026-12-17). WordPress tab has a "Prefer Softaculous (SSH)" checkbox. When SSH key is present it tries the Softaculous CLI over SSH; on any failure it falls back to the official zip + Fileman path.
- Imunify360 challenge message improved: error now explicitly mentions the bot check and recommends SSH or host exemption.

## Dashboard tokens and the plain dashboard (2026-12-18)

The owner wants the dashboard on their own cPanel as vanilla JavaScript at `dash.pincodeit.com`. It uses personal tokens (Settings, "Dashboard tokens") and a JSON API at `/api/dash/…`; design and security notes in `docs/superpowers/specs/2026-12-18-dashboard-tokens-design.md`. Migration `0020_dashboard_tokens.sql` is applied by `npm run build` on deploy. Env override: `DASH_ALLOWED_ORIGINS` (comma-separated https origins). Do not loosen the sibling-site isolation to make this work.

## Other open items (not started, owner has not approved)

- **Google sign-in inside the native apps:** needs a one-time-code hand-off (short-lived single-use code, `pincode://auth/callback?code=...`, `/api/native/auth/exchange`) plus deep-link handling in both shells. Touches sign-in, so plan it carefully. Until then the apps support email/password and GitHub.
- **FCM push sending:** needs a Firebase service-account key pasted on Integrations.
- Compute today's tasks and call `native.syncTodayTasks` for the Android widget.
- `npm audit` plus an OSV-Scanner GitHub Action that fails on high severity.
- Text-only activity lines (Admin, Files, project Activity tab) still have no avatars. (Now addressed for project and files.)

## Things the owner still has to do themselves

Revoke the old cPanel token and create a new one; set `ANDROID_CERT_SHA256` and the `NATIVE_*` version variables on Vercel; add the Android and Windows signing secrets in the native repo; paste a Firebase key; add TURN credentials on Integrations for reliable calls across networks.

## Not verified

Nothing in the native apps has been built or run. The new endpoints were tested locally only with dev auth. Browser tests of Nearby resume used Chromium only.
