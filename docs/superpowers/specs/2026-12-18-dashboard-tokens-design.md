# Dashboard tokens and the plain JavaScript dashboard (design)

## Intent
The owner wants the Team Workspace dashboard to run from their own cPanel hosting as a plain HTML, CSS and JavaScript site (no Node.js app), at a sub-domain such as `dash.pincodeit.com`, with read and write access to tasks.

## Why not the session cookie
The website refuses scripted same-site and sibling sub-domain requests on purpose (`src/lib/auth/isolation.server.ts`, `__Host-` cookies, Better Auth trusted origins). A page on `dash.pincodeit.com` cannot ride that cookie, and weakening the isolation would weaken the whole app. So the external page gets its own, narrower credential.

## Approaches
1. **Personal token + JSON API with strict CORS + static page (picked).** A member creates a token in Settings. It is shown once, stored only as a SHA-256 hash, expires (1 to 90 days), can be revoked, and is either read-only or read and write. The page keeps it in `sessionStorage` (or `localStorage` if the member ticks the box) and sends it as a Bearer header. No cookies, so no ambient authority.
2. Share the cookie across sub-domains. Rejected: breaks the isolation rule above.
3. Node.js app on cPanel proxying the workspace. Rejected by the owner (wants vanilla JavaScript) and it would keep a long-lived secret on shared hosting.

## What was built
- `migrations/0020_dashboard_tokens.sql`: table `dashboard_tokens`.
- `src/server/dash-token.server.ts`: token create, list and revoke (max 5 active per member, a viewer cannot make a write token, every create and revoke is logged) and the API `dashApi()`.
- `src/routes/api/dash/$.ts`: GET, POST and OPTIONS handlers.
- `src/views/dash-tokens.tsx` on the Settings page, plus three server functions in `src/server/fns.ts`.
- The static site (`index.html`, `app.js`, `style.css`, `config.js`, `.htaccess`) is delivered separately to the owner; it is not part of this repo.

## API (`/api/dash/…`)
`GET me | dashboard | projects | members | tasks | tasks/:id`; `POST tasks`, `tasks/:id`, `tasks/:id/comments` (write tokens only). Calls run the same permission code as the website (`work.server`, `people.server`), so roles and project membership still apply. Only whitelisted task fields are accepted and bodies are capped at 64 KB.

## Security properties
- CORS allows only the origins in `DASH_ALLOWED_ORIGINS` (default `https://dash.pincodeit.com`), https only, never `*`, no credentials. Every response is `cache-control: no-store`.
- The dashboard response is cut down to what the page shows: no chat messages, files, GitHub data or activity feed. Members come without email addresses or notification settings.
- Database error text is never returned; the server logs only the error code.
- The page sets text only (no `innerHTML`), a strict CSP (`script-src 'self'`, `connect-src` only the workspace) and `.htaccess` headers.

## Anti-goals
No change to sign-in, cookies or the isolation rule. No admin, hosting, drive or chat access through a token.

## Tested (local, 2026-12-18)
Built server bundle called directly and through a real browser: 401 without, with a wrong, or with a revoked token; 403 when a read token writes; viewer cannot make a write token; 5-token limit; cross-member revoke refused; 404 and 400 mapping; 413 on big bodies; CORS preflight for the allowed and a foreign origin; create, edit, clear a due date and comment through the page; script and HTML in task text shown as text; mobile and dark mode.

## Not verified
Production deploy; the migration on Neon; a call from the real `dash.pincodeit.com` origin.
