# PINCODE IT Team Workspace

A private team workspace: projects, tasks, chat, files, notes and GitHub activity in one place.
Live at **https://team.pincodeit.com**. A short user guide is built into the app (**Help & Guide**).

## What is in it

| Area | Features |
| --- | --- |
| Sign-in and security | Email and password, GitHub, Google and X sign-in; Cloudflare Turnstile captcha; database-backed rate limiting; first-admin setup token; encrypted stored secrets; security headers and CSP; hidden from search engines |
| People | Roles and permissions, administrator approval, departments, personal profile page (avatar, details, notification settings, devices and password) |
| Work | Projects, tasks, Kanban board, calendar, roadmap, milestones, bug tracker, time tracking, templates, reports |
| Communication | Team chat with channels, project channels, direct messages and announcements; notifications; activity feed |
| Files | File manager, sharing, starred, recent, trash, storage and backups; **Nearby Share** (peer-to-peer transfer between devices on the same network) |
| Knowledge | Documentation, technical notes, SOPs, decisions, meeting notes; **Notepad** (Word-style editor, Bangla phonetic typing, six free Bangla fonts, export to PDF, Word, TXT, Markdown and HTML) |
| Development | GitHub integration with webhooks and repository activity; each project can link its GitHub repo, Vercel project, domain and cPanel account and shows the latest deploy status |
| Infrastructure (owners and Super Admins only) | The former admin Control Center at `/infra`: overview, Control Plane, Hosting & Deployments, cPanel Hosting, Vercel Manager, GitHub Repositories, Cloudinary Media, AI Tools Hub, Google Business Profile, Agency OS, PinFlix Analytics. Every write is recorded in the activity feed |
| Administration | Settings, user management, storage, backups, security audit, server health, integrations (connection tests for GitHub, Vercel, Cloudflare, cPanel, Cloudinary, Resend) |
| Navigation | Dashboard launchpad, inline search (Ctrl+K), floating Nearby and Chat buttons |

## Stack

- TanStack Start (React 19, Vite, Nitro) and TanStack Router, Query
- Better Auth for sign-in; PostgreSQL (Neon in production, PGLite locally)
- Tailwind CSS v4, Radix UI, lucide icons, TipTap editor
- Deployed on Vercel; pushing to `main` deploys to production

## Folder map

```
src/routes      pages (one file per URL)
src/views       page contents
src/components  shell, shared UI, shadcn-style components
src/server      server functions (fns.ts) and *.server.ts modules (database, auth checks)
src/lib         auth, workspace helpers, notepad (editor, exports, Avro typing)
src/vendor      third-party code kept in the repo (Avro Phonetic engine, MPL-1.1)
deploy          cPanel side of the nightly SQL copy (PHP)
migrations      numbered SQL files, applied automatically at build when DATABASE_URL is set
scripts         build, migration and preview helpers
server          Nitro middleware (security headers, branding)
```

Infrastructure code lives in `src/views/infra`, `src/server/infra` (route handlers in `src/server/infra/routes`,
loaded by the thin files in `src/routes/api/infra`) and `src/lib/infra`.

Rules the code follows: every server function checks the signed-in user, and every query about personal data
(profile, notes) uses the verified session user id, never an id sent by the browser. Every Infrastructure route
calls `requireInfra()` (owner or Super Admin); `tests/infra/route-guards.test.mjs` fails if one does not.

## Running it

```
npm install
npm run dev          # http://localhost:8080 (uses a local PGLite database)
npm run build        # production build; also regenerates the route tree
npm run typecheck
npm run lint
npm test             # stops after the first stage while the 8 branding tests below fail; the later stages are
                     # node --experimental-strip-types --test <files in package.json> and 'tests/infra/*.test.mjs'
```

## Settings (environment variables)

Set these in Vercel; never commit them.

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection (enables hosted mode and build-time migrations) |
| `BETTER_AUTH_SECRET` | Required in production, at least 32 characters; also derives the key that encrypts stored secrets |
| `BETTER_AUTH_URL` | The public address, for example `https://team.pincodeit.com` |
| `SETUP_TOKEN` | Required to create the first administrator on a hosted deployment |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub sign-in |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `VITE_GOOGLE_LOGIN=1` | Google sign-in with your own Google OAuth client. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google` |
| `VITE_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile captcha |
| `RESEND_API_KEY`, `MAIL_FROM` | Optional. Resend API key and a verified sender address (for example `PINCODE IT <no-reply@pincodeit.com>`). With both set, new accounts get a verification email |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_EMAIL_API_TOKEN`, `MAIL_FROM` | Optional alternative to Resend: send mail through Cloudflare Email Service (the domain must be onboarded to Email Sending; the API token needs email-sending permission). Used when both Cloudflare variables are set |
| `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_ROUTING_API_TOKEN`, `OFFICIAL_MAIL_DOMAIN` | Optional. With `CLOUDFLARE_ACCOUNT_ID` also set, approving a member creates `firstname@<domain>` (default `pincodeit.com`) in Cloudflare Email Routing, forwarding to their personal inbox once they confirm Cloudflare's link. The token needs Email Routing Rules: Edit (zone) and Email Routing Addresses: Edit (account) |
| Infrastructure | Owner rule `GITHUB_ALLOWED_IDS` (comma-separated GitHub numeric ids), provider keys (GitHub, Vercel, Cloudflare, cPanel, Cloudinary, Firebase, Upstash, Gemini, Google Business, PinFlix) and write switches. Full list in `.env.example` and `docs/MERGE-PLAN.md` §11. Provider keys can also be saved on Admin → Integrations; env vars win |
| `MIGRATE_ON_PREVIEW` | Optional. Vercel preview builds skip migrations unless this is `1`, so a preview cannot change the production database |
| `SQL_EXPORT_ENABLED` | Optional. Set to `true` to allow the nightly MySQL/MariaDB copy on the cPanel server (`/api/export/mysql`, Super Admin dashboard token only). Setup: `docs/CPANEL-SQL-COPY.md` |
| `EMAIL_VERIFICATION_REQUIRED` | Optional. Set to `1` (with the mail settings above) to block password sign-in until the email is verified. Off by default so existing users are not locked out |

## Database changes

Add a new numbered file in `migrations/` and list it in `scripts/migration-plan.test.mjs`.
Never edit a migration that has already been applied.

## Notes

- The admin Control Center (admin.pincodeit.com) has been ported into the owner-only Infrastructure area. What was done, what stays on the old app, manual steps and open points are in `docs/MERGE-PLAN.md`. The admin app's public endpoints (PinFlix, website enquiries and assistant, GitHub/Vercel webhooks, PinFlix sync cron) now also run here at the same paths, and requests on admin.pincodeit.com are redirected to the matching workspace page once that domain is added to this project (`docs/MERGE-PLAN.md` §13).

- `README-WINDOWS.md` describes the separate self-hosted office setup.
- The Avro typing engine in `src/vendor/avro-phonetic` is third-party (MPL-1.1); see the licence file beside it.
- Eight tests in `scripts/grok-pwa-plugin.test.mjs` and related files check the template's default app name and fail because this app is branded. They do not indicate a bug.
