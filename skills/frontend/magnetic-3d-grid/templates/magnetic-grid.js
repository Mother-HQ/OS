// Magnetic 3D grid: thumbnails scattered in 3D that tilt and drift as the mouse moves, a hovered image that
// is pulled towards the pointer, and a click that opens a full content preview.
// Reverse-engineered from Codrops "Magnetic 3D Grid Interaction with Content Preview" (MIT, © Codrops) and
// rebuilt without GSAP: one animation loop for the whole grid (the original runs one per item), CSS for the
// hover scale, and the View Transitions API for the open and close animation.
//
//   import { mountMagneticGrid } from './magnetic-grid.js';
//   const grid = mountMagneticGrid(document.querySelector('.mgrid'));   // grid.destroy() to remove
//
// Markup: .mgrid > a.mgrid__item[href="#preview-id"][data-title] > .mgrid__img ; each #preview-id is a .mgrid-preview
// with a button.mgrid-preview__close. Without JavaScript the links still jump to their previews.

const lerp = (a, b, t) => a + (b - a) * t;
const map = (x, a, b, c, d) => ((x - a) * (d - c)) / (b - a) + c;
const rand = (a, b) => a + Math.random() * (b - a);

const DEFAULTS = {
  ease: 0.06,        // how quickly the grid follows the mouse (the original uses 0.04)
  drift: [70, 100],  // range of sideways drift per item, px, across the full screen
  lift: [40, 65],    // range of vertical drift per item, px
  tilt: [5, 10],     // max extra tilt, degrees: x, y
  depth: [-200, -600], // translateZ at the edges and at the centre column, px
  pull: 0.3,         // share of the pointer's distance that a hovered image moves
};

export function mountMagneticGrid(root, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches; // the 3D drift is a mouse effect; touch gets the static layout
  const items = [...root.querySelectorAll('.mgrid__item')].map((el) => ({
    el, img: el.querySelector('.mgrid__img'),
    xs: rand(...o.drift), ys: rand(...o.lift), t: { x: 0, y: 0 }, r: { x: 0, y: 0 }, m: { x: 0, y: 0 }, hover: false,
  }));
  let W = innerWidth, H = innerHeight, mouse = { x: W / 2, y: H / 2 }, raf = 0, visible = true, open = null;

  // Resting pose: each item leans towards the centre and sits deeper the nearer it is to the middle column.
  const layout = () => {
    W = innerWidth; H = innerHeight;
    for (const it of items) {
      it.el.style.transform = '';
      const r = it.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      it.left = cx < W / 2; it.top = cy < H / 2;
      it.rY = it.left ? map(cx, 0, W / 2, o.tilt[1], 0) : map(cx, W / 2, W, 0, -o.tilt[1]);
      it.rX = it.top ? map(cy, 0, H / 2, -o.tilt[0], 0) : map(cy, H / 2, H, 0, o.tilt[0]);
      it.tZ = it.left ? map(cx, 0, W / 2, o.depth[0], o.depth[1]) : map(cx, W / 2, W, o.depth[1], o.depth[0]);
      it.rect = r;
      write(it);
    }
  };
  const write = (it) => {
    it.el.style.transform = `translate3d(${-it.t.x}px,${-it.t.y}px,${it.tZ}px) rotateX(${-it.rX - it.r.x}deg) rotateY(${-it.rY - it.r.y}deg)`;
    it.img.style.translate = `${it.m.x}px ${it.m.y}px`;
  };

  const tick = () => {
    for (const it of items) {
      it.t.x = lerp(it.t.x, map(mouse.x, 0, W, -it.xs, it.xs), o.ease);
      it.t.y = lerp(it.t.y, map(mouse.y, 0, H, -it.ys, it.ys), o.ease);
      it.r.x = lerp(it.r.x, it.top ? map(mouse.y, 0, H / 2, o.tilt[0], 0) : map(mouse.y, H / 2, H, 0, -o.tilt[0]), o.ease);
      it.r.y = lerp(it.r.y, it.left ? map(mouse.x, 0, W / 2, -o.tilt[1], 0) : map(mouse.x, W / 2, W, 0, o.tilt[1]), o.ease);
      const tx = it.hover ? (mouse.x - (it.rect.left + it.rect.width / 2)) * o.pull : 0;
      const ty = it.hover ? (mouse.y - (it.rect.top + it.rect.height / 2)) * o.pull : 0;
      it.m.x = lerp(it.m.x, tx, o.ease); it.m.y = lerp(it.m.y, ty, o.ease);
      write(it);
    }
    raf = requestAnimationFrame(tick);
  };
  const run = () => { cancelAnimationFrame(raf); if (!reduce && fine && visible && !open && !document.hidden) raf = requestAnimationFrame(tick); };

  const onMove = (e) => { mouse = { x: e.clientX, y: e.clientY }; };
  const onResize = () => { layout(); };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });

  // Hover: CSS scales the image (.is-hover); the loop pulls it towards the pointer.
  const enter = (it) => () => { it.hover = true; it.el.classList.add('is-hover'); it.rect = it.el.getBoundingClientRect(); };
  const leave = (it) => () => { it.hover = false; it.el.classList.remove('is-hover'); };

  // Open and close a preview. View Transitions animate between the two states where supported; elsewhere it simply switches.
  const swap = (fn) => (document.startViewTransition && !reduce ? document.startViewTransition(fn) : fn());
  const show = (it) => (e) => {
    const preview = document.querySelector(it.el.hash); if (!preview) return;
    e.preventDefault();
    it.img.style.viewTransitionName = 'mgrid-active';
    swap(() => {
      it.img.style.viewTransitionName = '';
      preview.querySelector('.mgrid-preview__img')?.style.setProperty('view-transition-name', 'mgrid-active');
      root.classList.add('is-hidden'); preview.classList.add('is-open'); preview.removeAttribute('hidden');
      open = { it, preview }; run();
      preview.querySelector('.mgrid-preview__close')?.focus();
    });
  };
  const hide = () => {
    if (!open) return;
    const { it, preview } = open;
    swap(() => {
      preview.querySelector('.mgrid-preview__img')?.style.setProperty('view-transition-name', '');
      it.img.style.viewTransitionName = 'mgrid-active';
      preview.classList.remove('is-open'); preview.setAttribute('hidden', ''); root.classList.remove('is-hidden');
      open = null; run(); it.el.focus();
    }).finished?.then(() => { it.img.style.viewTransitionName = ''; });
  };
  const onKey = (e) => { if (e.key === 'Escape') hide(); };

  const off = [];
  for (const it of items) {
    const h = [['pointerenter', enter(it)], ['pointerleave', leave(it)], ['click', show(it)]];
    h.forEach(([n, f]) => it.el.addEventListener(n, f)); off.push(() => h.forEach(([n, f]) => it.el.removeEventListener(n, f)));
    const close = document.querySelector(it.el.hash)?.querySelector('.mgrid-preview__close');
    if (close) { close.addEventListener('click', hide); off.push(() => close.removeEventListener('click', hide)); }
  }
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('resize', onResize); addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', run); io.observe(root);
  layout(); root.classList.add('is-ready'); run();

  return {
    destroy() {
      cancelAnimationFrame(raf); io.disconnect(); off.forEach((f) => f());
      removeEventListener('pointermove', onMove); removeEventListener('resize', onResize); removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', run);
    },
  };
}
