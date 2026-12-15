# Front-end effects

Reusable, measured effects taken from Mother projects and rebuilt as plug-in templates. Each one must pass the same bar: it adds nothing to first paint, it stops when nobody can see it, it respects reduced motion, and it still looks finished when it fails.

| Skill | What it gives | Cost |
|---|---|---|
| [glow-mark-signin](glow-mark-signin/SKILL.md) | Split sign-in page with an outlined logo lit by a light that follows the mouse | ~1 kB JS, no library |
| [daylight-globe](daylight-globe/SKILL.md) | Particle-globe background lit by the real sun, with optional live markers | ~3 kB JS + 15.6 kB data, no library |
| [magnetic-3d-grid](magnetic-3d-grid/SKILL.md) | Gallery floating in 3D that tilts with the mouse, magnetic hover, click-to-preview | 1.5 kB JS + 0.8 kB CSS, no library |
| [telescope-zoom](telescope-zoom/SKILL.md) | Pinned intro that zooms into a picture of nested rings as you scroll | 0.8 kB CSS + 0.4 kB fallback JS |
| [dashboard-grid](dashboard-grid/SKILL.md) | Terminal panels you drag by the header, resize from the corners, hide, lock and save as named layouts (insert.trade style) | ~36 kB with react-grid-layout, React not included |
| [scroll-story](scroll-story/SKILL.md) | Seven scroll-storytelling patterns in plain CSS (reveal, pinned steps, progress bar…) | 0.8 kB CSS + 0.5 kB fallback JS |

## Rules for every moving background or effect (OS §3.4, §3.12)
1. **Load after the page is usable:** dynamic import on idle or on first interaction; a CSS fallback is visible from the first paint.
2. **One cheap loop:** `requestAnimationFrame` only while visible (IntersectionObserver plus `visibilitychange`); no React re-render per frame; slow inputs (clock, data) update on a timer.
3. **GPU-friendly:** animate transform and opacity in CSS, or do the work in a shader; cap device pixel ratio at 2; prefer `low-power`.
4. **Reduced motion:** a still, complete version.
5. **Smallest tool that works:** CSS → SVG → canvas 2D → raw WebGL → a library. Add a library only when the effect truly needs it, and record its gzipped size.
6. **Prove it:** Lighthouse with and without the effect; LCP and TBT must not get worse. Attach screenshots.
