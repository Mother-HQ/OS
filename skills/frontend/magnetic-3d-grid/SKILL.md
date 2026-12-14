---
name: mother-magnetic-3d-grid
description: Build a gallery of images floating in 3D that tilt and drift with the mouse, pull towards the pointer on hover, and open a full content preview on click. Use for portfolios, product or case-study grids, or when asked for "the magnetic 3D grid".
---

# Magnetic 3D grid with content preview

Reverse-engineered from Codrops' "Magnetic 3D Grid Interaction with Content Preview" (demo: http://tympanus.net/Development/3DGridContentPreview/, MIT licence, © Codrops; keep the notice). Rebuilt without GSAP, imagesLoaded or Splitting: **1.5 kB JS + 0.8 kB CSS gzipped**.

![preview](preview.png)

## How it works
- Items are placed on a 50 × 50 CSS grid inside a container with `perspective: 1000px`.
- **Resting pose:** each item leans towards the centre (up to 5° on x, 10° on y) and sits deeper the nearer it is to the middle column (translateZ −200 to −600 px).
- **Mouse drift:** one animation loop moves every item towards a target set by the pointer, a fraction of the way per frame (`ease` 0.06), with a different random drift range per item. The original ran one loop per item.
- **Magnetic hover:** the hovered image moves 30% of the pointer's distance from its centre; CSS scales it to 1.1.
- **Preview:** a click uses the browser's View Transitions to morph the thumbnail into the preview image. Escape or the close button returns. Without View Transitions it switches instantly; without JavaScript, the links jump to the previews.

## Steps
1. Copy `templates/magnetic-grid.js` and `magnetic-grid.css`.
2. Markup: `main.mgrid > a.mgrid__item[href="#preview-id"][data-title]` with `--row`, `--col` (and optional `--rows`, `--cols`, `--i` for the entrance order) and a `.mgrid__img` inside. Each preview: `section.mgrid-preview#preview-id[hidden]` with `.mgrid-preview__img` and `button.mgrid-preview__close`.
3. `mountMagneticGrid(document.querySelector('.mgrid'))` after the images are in the page. Options: `ease`, `drift`, `lift`, `tilt`, `depth`, `pull`.
4. Use real `alt` text in the preview images; the grid thumbnails are links with a visible title on focus.

## Rules
- The 3D drift runs only with a mouse (`pointer: fine`), on screen, with the tab visible, and not while a preview is open. Phones get a plain two-column grid.
- Reduced motion: no drift, no entrance, no morph.
- Use 8–16 items; each is a compositor layer, so more costs memory.

## Check before merging
- Screenshots: grid, hover, preview open; desktop and phone.
- Tested here in Chrome: hover pull, open, Escape to close; the loop holds 60 frames a second.
