// Fallback for browsers without CSS scroll-driven animations: sets --p on each .tz__stage from the scroll position,
// eased with the same curve. Browsers that support animation-timeline never run the loop. About 0.4 kB.
export function mountTelescopeFallback(root = document) {
  if (CSS.supports('animation-timeline: view()') || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const scenes = [...root.querySelectorAll('.tz')];
  let raf = 0;
  const update = () => {
    raf = 0;
    for (const s of scenes) {
      const r = s.getBoundingClientRect(), span = r.height - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / span));
      s.querySelector('.tz__stage').style.setProperty('--p', p.toFixed(4));
    }
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); update();
  return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
}
