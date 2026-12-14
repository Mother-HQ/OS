---
name: mother-telescope-zoom
description: Build a pinned intro section where scrolling zooms the viewer into a picture made of nested rings, small images fly past the camera and the headline splits apart. Use for hero or intro sections that should feel cinematic, or when asked for "the Telescope zoom".
---

# Telescope zoom on scroll

The effect comes from the Telescope website's intro (Awwwards element: https://www.awwwards.com/inspiration/zoom-scroll-intro-telescope; Codrops rebuild with GSAP: https://tympanus.net/Tutorials/TelescopeZoom/). That rebuild's repository has **no licence**, so none of its code or images are used: this version is written from scratch on **CSS scroll-driven animations**, the browser's own scroll timeline, which runs off the main thread. **0.8 kB CSS + 0.4 kB fallback JS gzipped**, versus GSAP with ScrollTrigger and ScrollSmoother in the rebuild.

![preview](preview.png)

## How it works
- The section is 300vh tall; its stage is `position: sticky`, so scrolling advances time inside a fixed scene.
- One registered custom property, `--p`, runs from 0 to 1 across the section using `view-timeline` with `animation-range: contain`. Everything else is `calc()` on `--p`.
- **The picture:** seven copies of one image; six are scaled (1, 0.85 … 0.15) and softly masked, so they read as the rings of a lens. The stack scales from 0 to 1 with a smoothstep curve, and the rings lose their blur from the inside out.
- **Flying images:** inside `perspective: 100vh`, each moves `translateZ` towards and past the camera; `--d` staggers them.
- **Headline:** two halves slide apart to the edges.
- Browsers without scroll-driven animations get `telescope-zoom.js`, which writes the same `--p` from the scroll position.

## Steps
1. Copy `templates/telescope-zoom.css` and `telescope-zoom.js`, and start from `example.html`.
2. Set `--tz-image` to the hero image (use a modern format, sized for the screen) and place the flying images with `--x`, `--y`, `--d`. Mark them `loading="lazy"` and `alt=""`; they are decoration.
3. Change the scroll length by changing `.tz { height }` (300vh = 200vh of effect).
4. Do **not** add smooth-scrolling libraries: native scrolling keeps it light and accessible.

## Rules
- Reduced motion: no pinning; the finished picture is shown.
- The hero image is the page's Largest Contentful Paint: preload it, and keep it under about 200 kB.

## Check before merging
- Screenshots at 0%, 33%, 66% and 100% of the effect, desktop and phone.
- Tested here in Chrome: `--p` tracked the scroll exactly (0.33 and 0.66 at those points).
