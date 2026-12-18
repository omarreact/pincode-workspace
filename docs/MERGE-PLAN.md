# Merge plan: Admin Control Center + Team Workspace

Status: **Phase 1 (investigation) complete. Waiting for owner approval before Phase 2.**
No application code has been changed. Investigated 2026-12-18 at
`omarreact/pincode-workspace@0e7110a` (team) and `omarreact/Admin_Pincode_Projects@a832f15` (admin).

Only environment variable **names** appear in this document. No values were read or recorded.

---

## 1. Recommendation (decision needed)

**Port the admin pages into the team codebase (option b).** The team app becomes the single
workspace; the admin app keeps running unchanged at admin.pincodeit.com until the end.

You described the admin app as the base. It stays the base **as a product**: its owner, its
pages and its behaviour become the Infrastructure area, and your current access keeps working.
The **code** should live in the team repository, because that means far less rewriting:

| | (a) Team features into admin (Next.js) | (b) Admin pages into team (TanStack Start) — recommended |
| --- | --- | --- |
| Code to move | ~26,800 lines (25 views, 1,100-line chat server, WebRTC meetings, Nearby Share, notepad editor, PGLite, migration runner, Better Auth with 2FA/Turnstile/approval) | ~9,700 lines, most of it framework-free `lib/*` provider code |
| Auth | Would need Better Auth rebuilt in Next, or all team users moved to a new system | Team already has Better Auth, roles, approval, 2FA and GitHub sign-in; admin's GitHub ID allow-list maps onto it |
| Database | Admin has no SQL database (Redis + Firestore); would need the whole Postgres layer added | Postgres, numbered migrations, `projects`, `activity`, `audit_logs`, encrypted `integrations` already exist |
| Shared core asked for (one sign-in, one project list, one activity log, one integrations page) | Must all be built | Already exists in team; extend it |
| Risk to working code | High: every team feature is rewritten | Low: team features untouched; admin `lib/*` copied almost verbatim, only route wrappers and page shells change |

**Why the admin code ports cheaply:** its API routes are Web-standard `Request → Response`
handlers, which map one-to-one onto TanStack Start server routes in `src/routes/api/…`. Its
`lib/*` modules (GitHub, Vercel, cPanel, Cloudinary, Google Business, DNS, PinFlix) only use
`fetch`, `process.env` and `server-only`. Its 30 React components are client components; the
only Next.js-specific imports are `next/link` (5), `next/navigation` (12), `next/headers` (2),
`next/cache` (1) and `next/server` (38, all `NextResponse.json`, replaced by `Response.json`).

### Estimated effort (Phase 2)

Working sessions of focused agent work, each ending with typecheck, lint, tests and build:

| Step | Work | Estimate |
| --- | --- | --- |
| 0 | Shared core: `requireInfra()` guard, Infrastructure shell and nav, migration `0021`, owner bootstrap | 1 session |
| 1 | Port page groups, one commit each (see §6) — 9 groups | 4–6 sessions |
| 2 | Unified sign-in and roles (owner-safe, old app untouched) | 1 session |
| 3 | Project ↔ GitHub / Vercel / domain / cPanel links + deploy status on project page | 1 session |
| 4 | Infrastructure actions written to the shared activity log | 0.5 session (done alongside step 1) |
| 5 | One Integrations page; fix and test cPanel, Vercel, Cloudflare tests | 1–1.5 sessions |
| 6 | Fix "Project registry is unavailable" and "Live monitoring: Not connected" | 0.5 session |
| 7 | Redirect from admin.pincodeit.com behind a switch, off by default | 0.5 session |
| | **Total** | **≈ 10–12 sessions** |

Agency OS (Firestore) is the largest and least certain group; see question Q3.

---

## 2. Stack comparison and conflicts

| Area | Admin (admin.pincodeit.com) | Team (team.pincodeit.com) | Conflict / resolution |
| --- | --- | --- | --- |
| Framework | Next.js 16.3 App Router, React 19.2 | TanStack Start 1.168 (Vite 8, Nitro 3 beta), React 19.2, TanStack Router/Query | Pages rewritten as TanStack routes; API routes become server routes; components keep their markup |
| Auth | (1) Custom GitHub OAuth, HS256 JWT cookie `pincode_admin_session` (8 h), numeric GitHub ID allow-list. (2) Firebase Auth session cookie `pincode_team_session` for agency staff/clients | Better Auth 1.6: email/password, GitHub, Google, two-factor, Turnstile, admin approval, rate limiting | One system: Better Auth. Admin GitHub allow-list becomes an owner bootstrap rule (§5) |
| Roles | `admin` (every allow-listed GitHub user), and Firestore roles `project_manager`, `developer`, `designer`, `client` | `super_admin`, `admin`, `project_manager`, `developer`, `designer`, `viewer` (`src/lib/workspace/permissions.ts`) | No `client` and no "owner" role in team. Infrastructure = owner + `super_admin` (Q1) |
| Database | No SQL. Upstash Redis (launch ledger, project registry, cPanel audit, AI/GBP rate limits, PinFlix metrics). Firestore (Agency OS, invitations, audit, webhooks, GBP tokens, public enquiries) | PostgreSQL (Neon) via `pg`/Kysely, PGLite locally, 20 numbered migrations applied at build | Redis and Firestore stay as provider back-ends for the features that need them; the registry and logs move to Postgres |
| Styling | Tailwind v4 + 475-line `app/globals.css` with custom classes and hard-coded greens | Tailwind v4, Radix/shadcn components, own tokens | Admin CSS scoped under an `.infra` root class so it cannot leak into Team pages |
| Deployment | Vercel project `admin-pincode-projects` (not in the `devomar` Vercel team the connector can see; its links point to a team slug `omarreacts-projects`), daily cron `/api/pinflix/sync` | Vercel project `pincode-workspace` (team `devomar`); `npm run build` also runs `db:migrate` when `DATABASE_URL` is set | Cron moves to team `vercel.json`. Preview-build migrations need a decision (§9, Q6) |
| Security headers | Next defaults | `server/middleware/security-headers.ts` (protected platform file): `connect-src 'self' https://grok.com https://www.googleapis.com` | Blocks direct browser uploads to `api.cloudinary.com` used by Cloudinary Media (Q4) |
| Platform rules | none | `AGENTS.md` (Grok sandbox contract): keep `startup.sh`, `server/`, `public/__grok/`, `grokPwaPlugin()`, `<PreviewHostBridge />`, no `.env`, `npm install` without `-D` | Followed. Note: `docs/HANDOVER.md` says "push to main, no PRs"; your instruction for this job (branch + PR, never main) takes precedence |
| Tests | 12 `node --test` suites in `tests/` | `npm test` (node --test, 197 tests) | Admin tests move under `tests/infra/` and are added to `npm test` |

### Environment variable name collisions

| Name | Admin meaning | Team meaning | Plan |
| --- | --- | --- | --- |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Admin's own GitHub OAuth app, callback `/api/auth/callback` | Better Auth GitHub sign-in, callback `/api/auth/callback/github` | Team meaning wins; admin OAuth app is retired at the end |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Business Profile OAuth | Google sign-in and Drive | New names `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET` for Business Profile, falling back to the shared ones |
| `GITHUB_PAT` vs `GITHUB_TOKEN` | Repo/file access token | Repo access token | Read `GITHUB_TOKEN`, fall back to `GITHUB_PAT` |
| `CPANEL_API_HOST`, `CPANEL_API_USERNAME` vs `CPANEL_HOST`, `CPANEL_USER` | cPanel host/user | cPanel host/user | Accept both names (team names first) |
| `SESSION_SECRET`, `APP_ORIGIN` | JWT signing, origin check | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Ported code uses the team names; `SESSION_SECRET` still needed by public-enquiry signing |
| `GITHUB_WEBHOOK_SECRET` | Env var for `/api/webhooks/github` (Firestore) | Stored in `workspace_settings.github_webhook_secret` for `/api/github/webhook` | Keep both endpoints; separate webhooks |

---

## 3. Admin inventory: pages

Every page except `/login`, `/unauthorized`, `/invite`, `/team-login` checks the session on the
server (`requireUser()` or `getActor()`).

| Page (nav label) | Route | Components | APIs it calls | Depends on |
| --- | --- | --- | --- | --- |
| Overview | `/` | FeaturedProjects, ManagedSites, RepositoryExplorer | `/api/control-plane/catalog`, `/api/github/repositories` | Redis, GitHub |
| Control Plane | `/control-plane` | LaunchForm, ProjectMonitor, InfrastructureActions (VercelActions) | `/api/control-plane/capabilities`, `/launch`, `/catalog`, `/api/vercel/*`, `/api/github/create-repo`, `/manage-repo` | GitHub, Vercel, Redis |
| Hosting & Deployments | `/hosting` | HostingDashboard | `/api/hosting/dns` | Cloudflare DNS-over-HTTPS (public, no key) |
| cPanel Hosting | `/hosting/cpanel` | CpanelConsole, AdvancedCpanelTools | `/api/cpanel/*` (8 routes) | cPanel UAPI, Redis (audit) |
| Vercel Manager | `/vercel` | VercelProjectConsole | `/api/vercel/*` (9 routes) | Vercel |
| GitHub Repositories | `/repositories`, `/repositories/[repo]` | RepositoryExplorer, GitHubFileBrowser, RepositorySettings | `/api/github/*` | GitHub |
| Cloudinary Media | `/media` | MediaLibrary | `/api/media/list`, `/sign`; browser uploads to `api.cloudinary.com` | Cloudinary |
| AI Tools Hub | `/ai-tools` | AIToolsHub | `/api/ai/assist` | Gemini, Redis |
| Google Business Profile | `/admin/google-business` | GoogleBusinessConsole | `/api/google-business/*` (7 routes) | Google OAuth + Business Profile APIs, Firestore (token store), Redis, Gemini (optional) |
| Agency OS | `/admin/agency-os`, `/admin` | AgencyOperations, ProjectWorkspace, ProjectProvisioningModal, InvitationManager, DeliverableBoard, NotificationCenter, ChatWindow | `/api/agency/*` (19 routes), `/api/projects/provision*` | Firestore, Firebase Storage, Firebase Auth, GitHub, Vercel |
| Service Enquiries | `/admin/agency-os#operations-leads` | (Agency OS) | `/api/agency/crm/leads`; public `/api/public/enquiries`, `/api/public/assistant` | Firestore, Gemini |
| Integration Settings | `/settings` | (server page) | none | `lib/integrations/configuration.ts` (env presence only) |
| PinFlix Analytics | `/pinflix` | AnalyticsConsole | `/api/pinflix/metrics`, `/announcements` | Redis |
| Featured Projects | `/#projects` | FeaturedProjects (static list: LandBD, PinFlix, ILM, Live IPTV) | none | none |

**Not in your list but present in the admin app** (Firebase-signed-in staff and client portals):
`/manager`, `/dev`, `/designer`, `/client`, `/team-login`, `/invite`. They overlap with Team
features. They are **not** removed; they keep running on the old app until you decide (Q3).

## 4. Admin inventory: API routes

"Auth" column: `admin` = signed admin JWT via `read()`/`mutate()` (mutations also check exact
origin and `CONTROL_PLANE_WRITES_ENABLED`); `actor` = admin JWT or Firebase session with an
agency role; `public` = no user session.

| Route | Methods | Auth | Env var names | External |
| --- | --- | --- | --- | --- |
| `agency/assign`, `agency/unassign` | POST | actor (admin) | `AGENCY_ASSIGNMENTS_ENABLED`, `AGENCY_OPERATIONS_ENABLED`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firestore |
| `agency/audit`, `agency/clients`, `agency/crm/leads`, `agency/notifications`, `agency/my-tenants` | GET/POST | actor | `AGENCY_OPERATIONS_ENABLED`, `FIREBASE_*` | Firestore |
| `agency/deliverables` | GET, POST | actor | + `FIREBASE_STORAGE_BUCKET` | Firestore, Firebase Storage |
| `agency/invitations`, `agency/invitations/accept` | GET, POST | actor / invitee | `AGENCY_ASSIGNMENTS_ENABLED`, `AGENCY_OPERATIONS_ENABLED`, `FIREBASE_*` | Firestore, Firebase Auth |
| `agency/projects`, `…/members`, `…/tasks`, `…/stage`, `…/management`, `…/figma` | GET/POST | actor + project membership | `AGENCY_OPERATIONS_ENABLED`, `FIREBASE_*` | Firestore |
| `agency/projects/branch-protection` | POST | actor (admin) | `CONTROL_PLANE_WRITES_ENABLED`, `GITHUB_PAT`, `GITHUB_OWNER`, `FIREBASE_*` | GitHub |
| `agency/projects/env`, `…/preview-deploy` | POST | actor (admin) | `CONTROL_PLANE_WRITES_ENABLED`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `GITHUB_OWNER`, `FIREBASE_*` | Vercel |
| `projects/provision`, `projects/provision/status` | POST, GET | actor (admin) | `AGENCY_PROVISION_ENABLED`, `CONTROL_PLANE_WRITES_ENABLED`, `GITHUB_PAT`, `GITHUB_OWNER`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `FIREBASE_*` | GitHub, Vercel, Firestore |
| `ai/assist` | POST | actor (admin, PM, dev, designer) | `PINCODE_AI_ENABLED`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Gemini, Redis |
| `auth/login`, `auth/callback`, `auth/logout` | GET/POST | — | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_ALLOWED_IDS`, `SESSION_SECRET`, `APP_ORIGIN` | GitHub OAuth |
| `auth/firebase-token`, `auth/team-session`, `auth/team-logout` | POST | admin / Firebase | `FIREBASE_*`, `SESSION_SECRET` | Firebase Auth |
| `control-plane/capabilities`, `control-plane/catalog` | GET | admin | `GITHUB_PAT`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `CONTROL_PLANE_WRITES_ENABLED`, `CONTROL_PLANE_LAUNCH_ENABLED`, `UPSTASH_*` | Redis |
| `control-plane/launch` | GET, POST | admin + writes + launch flag | + `GITHUB_OWNER`, `WORDPRESS_GRAPHQL_URL`, `WORDPRESS_WEBHOOK_SECRET` | GitHub, Vercel, Redis |
| `cpanel/inventory`, `cpanel/files`, `cpanel/audit` | GET | admin | `CPANEL_API_HOST`, `CPANEL_API_USERNAME`, `CPANEL_API_TOKEN`, `CPANEL_DOCUMENT_ROOTS`, `CPANEL_WRITES_ENABLED`, `CPANEL_DESTRUCTIVE_ENABLED`, `CPANEL_BACKUP_WRITES_ENABLED`, `UPSTASH_*` | cPanel UAPI :2083, Redis |
| `cpanel/operations`, `cpanel/backups`, `cpanel/upload`, `cpanel/advanced`, `cpanel/file-content` | POST/GET | admin + cPanel write gates | same | cPanel UAPI, Redis |
| `github/repositories`, `github/files` | GET | admin | `GITHUB_PAT`, `GITHUB_OWNER` | GitHub |
| `github/files/write` | POST | admin + `GITHUB_FILE_WRITES_ENABLED` (only `admin/*` branches) | `GITHUB_PAT`, `GITHUB_OWNER` | GitHub |
| `github/create-repo`, `github/manage-repo` | POST | admin + writes | `GITHUB_PAT`, `GITHUB_OWNER`, `CONTROL_PLANE_WEBHOOK_HOSTS` | GitHub |
| `google-business/status`, `oauth/start`, `oauth/callback` | GET | admin | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GBP_ACCOUNT_ID`, `GBP_LOCATION_ID`, `GBP_TOKEN_ENCRYPTION_KEY`, `GBP_WRITES_ENABLED`, `FIREBASE_*` | Google OAuth, Business Profile, Firestore |
| `google-business/preview`, `ai-format`, `publish`, `location` | POST | admin (route guard) + `GBP_WRITES_ENABLED` for writes | + `GEMINI_*`, `PINCODE_AI_ENABLED`, `UPSTASH_*` | Google, Gemini, Redis |
| `hosting/dns` | GET | admin | — | `cloudflare-dns.com` (public DoH) |
| `media/list`, `media/sign` | GET, POST | admin; sign also needs `CLOUDINARY_UPLOADS_ENABLED` | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary |
| `pinflix/metrics`, `pinflix/announcements` | GET, POST | admin | `PINFLIX_ANALYTICS_PEPPER`, `UPSTASH_*` | Redis (Expo push) |
| `pinflix/events`, `pinflix/devices` | POST, DELETE | **public** (PinFlix app) | `PINFLIX_ANALYTICS_PEPPER`, `UPSTASH_*` | Redis |
| `pinflix/sync` | GET | **cron bearer** | `CRON_SECRET`, `UPSTASH_*` | pinflix.pincodeit.com |
| `public/enquiries`, `public/assistant` | POST | **public**, CORS for pincodeit.com | `SESSION_SECRET`, `GEMINI_*`, `FIREBASE_*` | Firestore, Gemini |
| `vercel/projects`, `vercel/deployment-events` | GET | admin | `VERCEL_TOKEN`, `VERCEL_TEAM_ID` | Vercel |
| `vercel/deploy`, `cancel-deployment`, `create-project`, `add-domain`, `verify-domain`, `manage-env`, `pause-project` | POST (+GET) | admin + writes | + `CONTROL_PLANE_VERCEL_PROJECT_ID`, `VERCEL_PROJECT_ID` | Vercel |
| `webhooks/github`, `webhooks/vercel` | POST | **HMAC signature** | `GITHUB_WEBHOOK_SECRET`, `VERCEL_WEBHOOK_SECRET`, `GITHUB_OWNER`, `VERCEL_TEAM_ID`, `FIREBASE_*` | Firestore |

**Data stores used by admin**
- Upstash Redis keys: `control-plane:v1:launch:*` (launch ledger), `control-plane:v2:project-catalog` (project registry), cPanel audit, AI and GBP rate limits, PinFlix metrics.
- Firestore collections: `tenants/*` (with `members`, `projects`, `tasks`, `deliverables`, `versions`, `reviews`, `rooms`), `users`, `agencyAudit`, `agencyLeads`, `agencyInvitations`, `notifications`, `provisioningJobs`, `providerProjects`, `projectNames`, `projectActivity`, `deployments`, `webhookEvents`, `figmaAssets`, `uploadSessions`, `publicSupportLimits`, `publicEnquiryReceipts`, `admin_integrations`, `admin_audit`.

**Endpoints other systems call on admin.pincodeit.com** (the redirect must not break these):
`/api/pinflix/events`, `/api/pinflix/devices` (PinFlix app), `/api/pinflix/sync` (Vercel cron),
`/api/public/enquiries`, `/api/public/assistant` (pincodeit.com website), `/api/webhooks/github`,
`/api/webhooks/vercel` (provider webhooks), `/api/google-business/oauth/callback` (Google OAuth redirect URI).

---

## 5. Team inventory: auth, roles, projects, activity

- **Sign-in:** Better Auth (`src/lib/auth/server.ts`), routes `/api/auth/$`. Email/password, GitHub, Google (opt-in), generic OAuth; two-factor; Turnstile; DB rate limit; first admin via `SETUP_TOKEN`; new accounts wait for admin approval (`members.status`). `requireUserId()` / `authMiddleware` on server functions; `scripts/check-auth-invariant.mjs` enforces it.
- **Roles:** `members.role` ∈ `super_admin`, `admin`, `project_manager`, `developer`, `designer`, `viewer`; one permission matrix in `src/lib/workspace/permissions.ts` (`can(role, action, resource)`), used by server and UI. Hosting already has an extra grant table (`hosting_access`, view/manage, Super Admin always manage).
- **Projects:** `projects` table (`0002`) with `code`, `name`, `status`, `owner_id`, `github_repo`, …; `project_members`; `project_links` (`0016`, live site / GitHub / downloads). No Vercel, domain or cPanel fields yet.
- **Activity log:** `activity` (user, action, entity, entity_id, detail, project_id) via `logActivity()` in `src/server/kit.server.ts`; `audit_logs` for security events; `task_activity`, `file_activity`; `github_events` from `/api/github/webhook`.
- **Integrations:** `integrations` table (`0014`), values sealed with AES-256-GCM keyed from `BETTER_AUTH_SECRET`; env vars take precedence; page `/admin/integrations`; tests for GitHub, Cloudflare, Vercel, Resend, cPanel.
- **Existing overlap with admin:** team already has `/admin/hosting` (cPanel over SSH or HTTPS) and `/github`. These are kept; the ported admin cPanel console sits beside them in Infrastructure, sharing one connection.

### Unified sign-in plan (no lock-out)
1. Infrastructure guard `requireInfra(userId)`: active member **and** (`role = super_admin` **or** the member's linked GitHub account id is in `GITHUB_ALLOWED_IDS`). The second rule is the "owner" rule, so the GitHub account you use on admin today gets in even before any role change.
2. You sign in to team with GitHub (already supported). Better Auth stores your numeric GitHub id in `account.accountId`; that is the same id admin allow-lists.
3. Nothing is removed from admin. Its GitHub OAuth app and cookies keep working until you switch the redirect on and confirm.
4. Every ported server route calls `requireInfra()` (or the team member check for Team-level data) before doing anything; `check-auth-invariant` is extended to cover `src/routes/api/infra/**`.

---

## 6. Phase 2 commit plan (one page group per commit)

All Infrastructure pages live under `/infra/*`, API under `/api/infra/*`. Navigation shows the
Infrastructure section only when `requireInfra` passes; the server checks it again on every call.

0. Core: `requireInfra`, `.infra` layout and nav, migration `0021_infrastructure.sql` (`project_infra` links: Vercel project id, domain, cPanel account/docroot; `infra_settings` incl. redirect switch). Also fix the stale list in `scripts/migration-plan.test.mjs` (pre-existing failure, §8).
1. Overview + Featured Projects + Managed websites (registry from Postgres, §7).
2. GitHub Repositories + file manager.
3. Vercel Manager.
4. Control Plane (launch, monitor, infrastructure actions).
5. Hosting & Deployments (DNS inspector).
6. cPanel Hosting (UAPI console, advanced tools, backups) on the shared cPanel connection.
7. Cloudinary Media (depends on Q4).
8. AI Tools Hub, Google Business Profile, PinFlix Analytics (+ public PinFlix/enquiry endpoints and cron).
9. Agency OS + Service Enquiries (depends on Q3).
10. Integrations page merge, connection-test fixes with tests.
11. Project page: linked repo / Vercel / domain / cPanel and live deploy status.
12. Redirect admin.pincodeit.com → `/infra`, behind a switch that is **off**.

Each infrastructure action (connection test, deploy, cancel, env change, domain change, file
commit, cPanel write, backup, media upload, GBP publish) calls `logActivity(..., "infra.*", ...)`
with no secret values, so it appears in the shared activity feed.

---

## 7. Root causes of the known admin problems

**"Managed websites — Project registry is unavailable."** `lib/control-plane/ledger.ts`
`listCatalogEntries()` reads the Redis hash `control-plane:v2:project-catalog`. `storage()` throws
when `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are missing, but that error is raised
*inside* the `try`, so it is swallowed and re-thrown as the generic "Project registry is
unavailable" (503). So the message appears both when Redis is not configured and when it is
unreachable; the code cannot tell you which. Most likely the Upstash variables are not set on the
admin Vercel project (I could not see that project with the connector to confirm; see Q5).
Fix in the merge: the registry becomes the shared Postgres `projects` table + `project_infra`
links, so it no longer depends on Redis; existing Redis entries (if any) are imported once when
Redis is configured. The error message will state the real reason.

**"Live monitoring — Not connected."** This is hard-coded text in `app/page.tsx` (the stats
card); no code ever checks anything. Fix: compute it from real data — count of linked Vercel
projects and their latest deployment states (READY / ERROR / BUILDING) from the Vercel API, and
show "Not connected" only when `VERCEL_TOKEN`/`VERCEL_TEAM_ID` are absent, with a link to
Integrations.

## 8. Why the team app's connection tests fail (findings so far)

From reading the code (`src/server/integrations.server.ts`, `src/server/cpanel.server.ts`). These
are evidence-based hypotheses; Phase 2 adds tests and clearer error messages that pin down which
one applies, and fixes each.

- **Cloudflare:** the test calls `GET /client/v4/user/tokens/verify`. That endpoint only verifies
  *user* API tokens. Cloudflare **account-owned** tokens must be verified at
  `/client/v4/accounts/{account_id}/tokens/verify`, and fail on the user endpoint. A Global API
  Key also fails because the test sends it as a Bearer token. Fix: try the account endpoint when
  `CLOUDFLARE_ACCOUNT_ID` is set, then the user endpoint; report which kind was detected.
- **Vercel:** the test calls `GET /v2/user` with no `teamId`. A token scoped to a team (as the
  admin app uses, always with `VERCEL_TEAM_ID`) can be refused there, while admin's working calls
  go to `/v9/projects?teamId=…`. Fix: reuse admin's `vercelRequest()` and test with the same
  team-scoped project list call.
- **cPanel:** (1) Over HTTPS, the host's Imunify360 bot check answers with an HTML page (documented
  in `docs/HANDOVER.md`). (2) The SSH path hard-codes port **22**; many shared hosts use another SSH
  port and/or allow SSH only from listed IPs, which Vercel functions cannot satisfy. (3) Key names
  differ from admin (`CPANEL_HOST`/`CPANEL_USER` vs `CPANEL_API_HOST`/`CPANEL_API_USERNAME`), so a
  value set under the admin names is never found. (4) Reads use `POST` with a form body where admin
  (described as working) uses `GET` with query parameters and `Accept: application/json`. Fix:
  accept both names, add `CPANEL_SSH_PORT`, use admin's request shape for HTTPS reads, and return
  a specific message per failure (not found, rejected, bot check, SSH refused, timeout).
- **All three:** if `BETTER_AUTH_SECRET` changed after keys were saved, decryption fails and
  `getSecret()` silently returns "", so the test says "No … saved". Fix: report "saved key cannot
  be decrypted, save it again".

I could not run the live tests (no access to stored keys, and I must not read them). Please tell
me the exact message each Test button shows today (Q5); that settles which cause applies.

---

## 9. Baseline check results (unchanged code, 2026-12-18)

| Repo | typecheck | lint | tests | build |
| --- | --- | --- | --- | --- |
| team | pass | pass (0 errors, 12 warnings) | **9 of 197 fail** — 8 template-branding tests in `scripts/grok-pwa-plugin.test.mjs` (documented in README) and `migration-plan.test.mjs` "application migrations are globbed" (list not updated for `0016`–`0020`). All pre-existing. | pass (migrate skipped: no `DATABASE_URL` locally) |
| admin | pass | **fails**: `eslint` is not installed and there is no `eslint.config.*` (pre-existing; CI does not run lint) | all 12 suites pass | pass |

---

## 10. Questions for you before Phase 2

- **Q1 Who is an "owner"?** Team has no owner role. Proposal: owner = any member whose linked GitHub id is in `GITHUB_ALLOWED_IDS` (copied from admin), plus every `super_admin`. Plain `admin` role sees Team only. OK?
- **Q2 Approve option (b)** — port admin into the team repo, Infrastructure under `/infra`.
- **Q3 Agency OS and the Firebase portals.** Agency OS (CRM, clients, deliverables, invitations) runs on Firestore with its own Firebase sign-in for staff and clients (`/manager`, `/dev`, `/designer`, `/client`, `/team-login`). Proposal: port Agency OS and Service Enquiries into Infrastructure **still using Firestore** (no data migration; owner-only), and leave the Firebase staff/client portals running on the old app until you decide whether to retire them in favour of Team. Is there live data in Firestore you rely on?
- **Q4 Cloudinary uploads** go from the browser straight to `api.cloudinary.com`. The team app's security headers (a protected platform file) block that. Allow me to add `https://api.cloudinary.com` to `connect-src` in `server/middleware/security-headers.ts`? Otherwise uploads stay on the old app for now (listing works either way).
- **Q5 Evidence:** the exact messages the team Integrations "Test" buttons show for cPanel, Vercel and Cloudflare, and whether `UPSTASH_REDIS_REST_URL`/`_TOKEN` are set on the admin Vercel project (names only).
- **Q6 Preview deploys and migrations:** pushing a branch makes Vercel build a preview, and `npm run build` runs migrations if the preview has `DATABASE_URL`. If previews share the production Neon database, my new migration `0021` would be applied to production from the PR preview. Is `DATABASE_URL` set for Preview, and is it a separate Neon branch? If unsure, I will make the migrator skip on `VERCEL_ENV=preview` unless `MIGRATE_ON_PREVIEW=1`.

## 11. Manual steps you will need (Phase 2 onward)

Set in the **pincode-workspace** Vercel project (Production), never in code:
`GITHUB_ALLOWED_IDS`, `GITHUB_OWNER`, `VERCEL_TEAM_ID`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`,
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET`,
`GBP_ACCOUNT_ID`, `GBP_LOCATION_ID`, `GBP_TOKEN_ENCRYPTION_KEY`, `GEMINI_API_KEY`, `PINFLIX_ANALYTICS_PEPPER`,
`CRON_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET`,
`VERCEL_WEBHOOK_SECRET`, `GITHUB_WEBHOOK_SECRET`, and the feature gates you want on (`CONTROL_PLANE_WRITES_ENABLED`,
`CPANEL_WRITES_ENABLED`, `GITHUB_FILE_WRITES_ENABLED`, `CLOUDINARY_UPLOADS_ENABLED`, `GBP_WRITES_ENABLED`, …) —
copy the same values the admin project uses. Provider keys can instead be pasted on Integrations.
Later (when you confirm the redirect): add Google OAuth redirect URI `https://team.pincodeit.com/api/infra/google-business/oauth/callback`,
repoint the GitHub/Vercel webhooks, the PinFlix app and the website enquiry form, then switch the redirect on.
No DNS change is needed for the redirect itself (admin.pincodeit.com stays on its own project).

## 12. Undone or uncertain (Phase 1)

- Admin's Vercel project is not visible through the connector (different team), so its env names and logs were not checked.
- Live connection-test failures were diagnosed from code only (§8).
- Whether Firestore holds live Agency OS data is unknown (Q3).
- Effort estimates assume Q3 = "port on Firestore"; migrating Agency OS to Postgres would add ≈3–4 sessions.
