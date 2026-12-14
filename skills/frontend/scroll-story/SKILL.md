---
name: mother-scroll-story
description: Add scroll storytelling with plain CSS: elements that rise into view, a title page that lifts away, headline letters that turn into place, a reading progress bar, a pinned scene whose steps advance with scroll, a carousel that focuses the centred card, and layers that approach from depth. Use for long reads, explainers, reports, newsletters and landing pages.
---

# Scroll-story kit

Patterns from NRK's scroll-driven storytelling (Chrome case study: https://developer.chrome.com/blog/nrk-casestudy) and Adam Argyle's notebook of scroll-driven animations (https://nerdy.dev/scroll-driven-animations-notebook). The code is our own. **0.8 kB CSS + 0.5 kB fallback JS gzipped, no library.** NRK measured a scroll task falling from about 1 ms to 0.16 ms when it moved to CSS scroll-driven animations.

![preview](preview.png)

## The seven patterns (classes in `templates/scroll-story.css`)
| Class | Effect |
|---|---|
| `.ss-reveal` | Fades and rises as it enters the viewport |
| `.ss-leave` | A title page lifts and fades as you scroll past it |
| `.ss-letters` | Each letter (wrapped in `<span style="--i:n">`) scales and turns into place |
| `.ss-progress` | A reading progress bar across the top of the page |
| `.ss-story` + `.ss-story__stage` + `.ss-step[style="--at:.3"]` | A pinned scene; `--sp` runs 0 → 1 with scroll and each step switches on at its `--at` (NRK's building whose lights go out one by one) |
| `.ss-carousel` | In a horizontal snap row, the centred card is full strength and the rest dim |
| `.ss-zstack` | Children approach from far away as they scroll in |

## Rules
- Everything sits behind `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`. Older browsers run `scroll-story.js` (reveal by IntersectionObserver, story progress by a scroll listener). Reduced motion shows all content, still and complete.
- Motion carries the story; the words must make sense without it.
- Animate only opacity, transforms and custom properties; never width, height or top.

## Steps
1. Copy `templates/scroll-story.css` and `scroll-story.js`; call `mountScrollStoryFallback()` once.
2. Add the classes to the page's own markup. For a pinned scene, set its length with `--ss-length` (300vh is a good start) and drive children from `--sp` in `calc()`.

## Check before merging
- Scroll through in Chrome and Safari, and once with "reduce motion" on.
- Tested here in Chrome: the pinned scene's progress followed the scroll from 0 to 1; reveals and the carousel focus ran without errors.
