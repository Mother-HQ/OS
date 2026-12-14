---
name: mother-daylight-globe
description: Add a moving particle globe as a page background, lit where the sun is right now and dark where it is night, with optional glowing markers (for example trading centres while their markets are open). Use when a landing page or hero needs "the Littera Mundi globe" or a live, world-themed animated background that must not slow the page.
---

# Daylight globe background

Reverse-engineered from Littera Mundi's home page (`lib/runtime.js`), then rebuilt without Three.js. Same look, about 3 kB of gzipped JavaScript instead of about 132 kB (the Three.js classes the original imports, measured with three 0.187.0), plus 15.6 kB of coastline data. Coastlines: Natural Earth (public domain).

![preview](preview.png)

## How it works
- **Land as dots.** `data/land.json` holds 6,033 points on a 2.8° grid over land, as `[lon×10, lat×10, …]` integers. Each becomes a unit vector on a sphere once, at start-up.
- **One draw call.** All dots are WebGL points in one buffer. The vertex shader rotates and projects them, so the CPU does almost nothing per frame.
- **Real sunlight.** `subsolarPoint()` finds where the sun is overhead from the visitor's clock: declination from the day of the year, longitude from UTC time with the equation of time (accurate to about 1°). The shader takes `dot(normal, sun)` and blends night → first light → day colours across the terminator.
- **Live markers.** Optional points glow while `open()` is true; `isOpen({tz, hours, days})` uses `Intl.DateTimeFormat` for local opening hours. Holidays are not included, and the page must say so.
- **The far side** fades to 8% instead of vanishing, which gives depth without a depth buffer.

## Load-time rules (these make it "free")
1. **Never in the critical path.** The page renders with a CSS fallback disc; the module and data load on `requestIdleCallback`, and the canvas fades in on its first frame (`DaylightGlobe.tsx`).
2. **Serve the data as a static file** (`/globe/land.json`, long cache), not inside the JavaScript bundle.
3. **Pause when unseen:** off screen (IntersectionObserver), tab hidden, or WebGL context lost. Sun and markers update once a minute, not per frame.
4. **Respect reduced motion:** one still frame, redrawn each minute so the light stays true.
5. **Cap the cost:** device pixel ratio ≤ 2, no antialiasing, no depth buffer, `powerPreference: 'low-power'` so a laptop's discrete GPU stays asleep.
6. **Fail quietly:** no WebGL means the CSS fallback stays and nothing breaks.

## Steps
1. Copy `templates/daylight-globe.js`, `DaylightGlobe.tsx` and `daylight-globe.css` into the product, and `data/land.json` to `public/globe/land.json`.
2. Place `<DaylightGlobe />` as the first child of the page (it sits behind the content). Pass `colors` from the product's tokens: `night`, `dawn`, `day`, `on`, `off`.
3. Optional markers: `[{ lon, lat, open: () => isOpen({ tz: 'Europe/London', hours: [[480, 990]] }) }]`.
4. Options in `mountDaylightGlobe`: `fill` (globe size, default 0.8 of the height), `pointSize`, `spin` (rad/s), `tilt`, `faceDawn` (start with the morning line in view), `drag`.
5. State what is live and its limits on the page, for example "Daylight is live from your device's clock; market holidays are not included."

## Check before merging
- Lighthouse on the page with and without the globe: Largest Contentful Paint and Total Blocking Time must not get worse (Mother PF-04, FE-15).
- Screenshot desktop and phone, and with "reduce motion" on.
- Tested here: renders in Chrome with software WebGL at 60 frames a second, 1280 × 720; mount 13–105 ms.

## Not carried over from the original
Littera Mundi's field also morphs between six shapes as the reader scrolls, draws great-circle links and responds to the spoken brief. Those are page-specific; add them only if a product needs them.
