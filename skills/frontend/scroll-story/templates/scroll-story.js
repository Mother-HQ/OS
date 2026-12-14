// Fallback for browsers without CSS scroll-driven animations (NRK uses the same approach: a scroll listener with
// requestAnimationFrame that writes a progress variable). Supported browsers return at once. About 0.5 kB.
export function mountScrollStoryFallback(root = document) {
  if (CSS.supports('animation-timeline: view()') || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ss-in'); io.unobserve(e.target); } }),
    { rootMargin: '0px 0px -10% 0px' });
  root.querySelectorAll('.ss-reveal').forEach((el) => io.observe(el));
  const stories = [...root.querySelectorAll('.ss-story')];
  let raf = 0;
  const update = () => {
    raf = 0;
    for (const s of stories) {
      const r = s.getBoundingClientRect(), span = r.height - innerHeight;
      s.querySelector('.ss-story__stage')?.style.setProperty('--sp', Math.min(1, Math.max(0, -r.top / span)).toFixed(4));
    }
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  if (stories.length) { addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); update(); }
  return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
}
