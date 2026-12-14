# PINCODE IT Branding Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the ID card, joining letter, welcome email, app screens and a new admin Branding page one look taken from pincodeit.com/services.

**Architecture:** One shared palette module feeds the print designs (jsPDF/HTML email) and the app's CSS tokens. Print gets flat tinted "glass" panels (no blur in PDF); the app gets real glass via `backdrop-filter`. Branding page reuses the existing `buildIdCard`/`buildJoiningLetter`/`welcomeEmail` builders for previews.

**Tech Stack:** TanStack Start, Tailwind v4 tokens in `src/styles.css`, jsPDF, node:test.

**Spec:** `docs/superpowers/specs/2026-12-14-pincode-branding-design.md`

## Global Constraints
- Palette (hex): page `#f8faf8`, ink `#101714`, green `#008f64`, deep `#0d4033`, halo `#00b980`, mint `#e6f7ee`. Font Inter, headline weight 800, tight tracking.
- Never touch `public/__grok/`, `server/`, `scripts/grok-pwa-*`, `<PreviewHostBridge />`. No `.env`. No PRs: commit and push to `main`, stage explicit paths.
- Keep chat full-screen layout and the 2-column ID card with bleed and crop marks.
- Gate each task: `npx tsc --noEmit`, `npx eslint src`, `npx vite build` clean.

## Review Focus
- Member with no avatar: card shows the user icon/initial placeholder, not a broken image.
- Very long name or job title: wraps/shrinks on the card, never overflows the panel.
- Dark mode: glass cards stay readable (text contrast on `html.dark`).
- Phone width (360px): rounded panels do not add horizontal scroll.
- Member without `memberNo`/department: card and Branding preview still render.

---
### Task 1: Shared palette and ID card

**Files:**
- Create: `src/lib/brand.ts`, `src/lib/brand.test.ts`
- Modify: `src/server/welcome-design.server.ts` (`buildIdCard`, `cardBackground`, `pill`, colour constants), `package.json` (add test to script)

**Interfaces:**
- Produces: `BRAND: { page, ink, green, deep, halo, mint, muted }` (hex strings), `hexToRgb(hex: string): [number, number, number]`, `fitText(text: string, maxChars: number): string` (ellipsis truncation) — used by later tasks.

- [ ] **Step 1: Failing test** in `brand.test.ts`: `hexToRgb("#008f64")` equals `[0,143,100]`; `BRAND.green === "#008f64"`; `fitText("abcdefghij", 6)` equals `"abcde…"`; `fitText("abc", 6)` equals `"abc"`.
- [ ] **Step 2:** Run `node --experimental-strip-types --test src/lib/brand.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `src/lib/brand.ts` with the signatures above.
- [ ] **Step 4:** Run the test. Expected: 4 pass.
- [ ] **Step 5:** In `welcome-design.server.ts` replace the local RGB constants with `hexToRgb(BRAND.*)`. Redesign `buildIdCard` front: `#f8faf8` card, large rounded mint panel with deep-green header strip carrying the logo, rounded photo frame (placeholder when `avatar` is null), name in Inter 800 (`fitText` to avoid overflow, shrink font for long names), role pill in green, member code and department as small labels, QR in a `#0d4033` rounded block. Back: deep-green with halo circle, contact lines, `siteUrl()`. Keep bleed/crop marks.
- [ ] **Step 6:** Render sample PDF to PNG with a one-off script using `buildIdCard` with a long name and no avatar; open and check it visually (front and back, no overflow).
- [ ] **Step 7:** Gate commands, then `git add` the four paths, commit "Restyle ID card to pincodeit.com look", push.

### Task 2: Joining letter and welcome email

**Files:** Modify `src/server/welcome-design.server.ts` (`buildJoiningLetter`, `welcomeEmail`).

**Interfaces:** Consumes `BRAND`, `hexToRgb` from Task 1.

- [ ] **Step 1:** Letter: `#f8faf8` page, deep-green header band with logo, Inter 800 heading, mint rounded panel for the member details, green accent rule; remove the old gradient bar.
- [ ] **Step 2:** Email: table-based HTML, `#f8faf8` background, white rounded card, deep header with logo, green pill button linking to `siteUrl()`; plain-text part unchanged in content.
- [ ] **Step 3:** Render letter to PNG and check; render email HTML to a file and check in a browser tab at 600px and 360px widths.
- [ ] **Step 4:** Gate commands, commit "Restyle joining letter and welcome email", push.

### Task 3: App tokens and components

**Files:** Modify `src/styles.css`, `src/components/shell.tsx`, `src/components/ui/*` only where radius/buttons are hard-coded.

- [ ] **Step 1:** In `@theme` set `--radius-lg: 0.75rem`, `--radius-xl: 1rem`, `--radius-2xl: 1.5rem`, `--radius-3xl: 2rem`; add `.glass` utility (`background: color-mix(in srgb, var(--color-surface) 78%, transparent); backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,.78); box-shadow: var(--shadow-card)`) with a dark-mode variant using `--color-line` border.
- [ ] **Step 2:** Page headings (`h1`) get `font-weight: 800; letter-spacing: -0.03em`; primary buttons become pill (`rounded-full`); dashboard/cards use `.glass`.
- [ ] **Step 3:** Check dashboard, projects, settings and chat in light and dark at desktop and 360px (no horizontal scroll, chat still full-screen).
- [ ] **Step 4:** Gate commands, commit "Apply pincodeit.com glass style to app", push.

### Task 4: Branding page

**Files:**
- Create: `src/views/branding.tsx`, `src/routes/_ws/admin/branding.tsx`, `src/server/branding.server.ts`
- Modify: `src/server/fns.ts` (add `brandingPreview`), `src/components/shell.tsx` (nav "Branding" under Administration)

**Interfaces:**
- Produces: `brandingPreview({ data: { userId?: string } }): Promise<{ cardPdfBase64: string; letterPdfBase64: string; emailHtml: string }>` — admin-only (`isAdmin`), defaults to the caller; with `userId` it renders that member's card.

- [ ] **Step 1:** `branding.server.ts`: `assertAdmin`, load member via `loadWelcomeData` (export it from `welcome.server.ts`), build the three outputs.
- [ ] **Step 2:** Page: colour swatches with hex, font sample, logo, member picker, embedded PDF previews (`<iframe>` of data URL), email in a sandboxed iframe, "Download card" button.
- [ ] **Step 3:** Non-admin cannot open the route or call the function (test via `can(role,"read","integration")`-style check or direct call returning an error).
- [ ] **Step 4:** Gate commands, commit "Add admin Branding page", push, confirm Vercel deployment READY.
