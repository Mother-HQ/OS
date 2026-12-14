---
name: mother-glow-mark-signin
description: Build a split sign-in or create-account page whose brand mark is drawn in outline and lit by a soft light that drifts on its own and follows the mouse. Use when a product needs its sign-in, sign-up or authenticator screens, or asks for "the UNAVI sign-in" look.
---

# Glowing-mark sign-in page

Reverse-engineered from UNAVI's sign-in (`app/components/UnaviMarkGlow.tsx`, `AuthFrame.tsx`, `globals.css` `.auth-split`). The effect costs about 1 kB of JavaScript, no library, no image and no layout work per frame, so it does not affect load time.

## How it works
- The logo is split into its separate shapes and drawn twice: a faint base outline, and a bright outline whose stroke is an SVG **radial gradient**.
- Each animation frame moves the gradient's centre (`cx`, `cy`) a fraction of the way towards a target: the pointer, converted into logo units with `getScreenCTM().inverse()`, or after 2 s of rest a slow figure-of-eight drift. Easing is `current += (target − current) × 0.08`.
- Only two attributes change per frame. React never re-renders. `vector-effect: non-scaling-stroke` keeps the lines hairline at any size.

## Steps
1. **Prepare the mark.** Export the logo as SVG and split it into its closed shapes (one path each) in `templates/mark-paths.ts`. Set the viewBox to the logo's box plus a margin of about 8% on every side.
2. **Copy the templates** into the product: `GlowMark.tsx` (component), `AuthSplit.tsx` (layout), `auth-split.css` (styles). Replace the lockup images, headline and the GlowMark label (the product name).
3. **Set the three glow tokens per theme:** `--glow-core` (centre of the light), `--glow-mid` (its colour), `--mark-base` (the resting outline, about 20% opacity). The rest uses the product's own tokens.
4. **Keep the product's own form.** The layout wraps the existing fields, OAuth button and errors; never copy another product's auth logic.
5. **Tune if needed:** `ease` 0.05–0.15, `radius` about two-thirds of the mark's width, `restAfter` 1.5–3 s.

## Rules
- Reduced motion: the light stays still (already handled). The loop pauses when the mark is off screen or the tab is hidden (already handled).
- Contrast: the form must pass WCAG 2.2 AA on its own; the mark is decoration with a text name and carries no information.
- On phones the mark shrinks to about 120 px above the form; do not hide the form below the fold.
- A third-party sign-in button follows that provider's own brand rules (Google: white pill, grey border, four-colour G).

## Check before merging
- Screenshots of the page on desktop and phone, dark and light themes (Mother FE-16).
- With "reduce motion" on, nothing moves.
- Performance panel: the page idles under 1 ms of script per frame while the light moves.
