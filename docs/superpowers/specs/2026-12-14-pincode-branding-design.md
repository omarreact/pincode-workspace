# PINCODE IT branding refresh (design)

## Intent
One consistent look taken from https://www.pincodeit.com/services across the ID card, joining letter, welcome email, the workspace screens, and a Branding page for admins.

## Site style (observed)
Page #f8faf8, ink #101714, green #008f64, deep #0d4033, halo #00b980, mint #e6f7ee. Inter 800 tight headlines, large rounded glass panels (white ~75% with soft green shadow), pill buttons, small spaced labels.

## Goals
- Print and mail (ID card front/back with bleed and crop marks, A4 joining letter, welcome email) use the site palette, type and glass-panel look with the real logo.
- App screens: glass cards, rounded panels, pill buttons, Inter 800 headings, via the existing CSS tokens in `src/styles.css`.
- Branding page (admin): logo, colors, fonts, live previews of card, letter and email, plus per-member card generation.

## Non-goals / anti-goals
- No change to protected Grok files. No layout rewrites that break chat full-screen or phone layouts. No new dependencies unless needed.

## Approaches
1. Token-first (picked): update the colour/radius/type tokens once, then restyle components that hard-code looks. Smallest diff, consistent result.
2. Per-component rewrite: more control, much larger diff and regression risk.

## Order
1. ID card (front/back) in `welcome-design.server.ts`; 2. letter and email; 3. app tokens and shell/cards; 4. Branding page `/admin/branding`.
Each step is pushed to `main` and checked before the next (tsc, eslint, build, sample PDF render).

## Left to the builder
Exact spacing, shadow values and glass blur; gradient fallback in PDF (no blur in jsPDF, so use flat tinted panels).
