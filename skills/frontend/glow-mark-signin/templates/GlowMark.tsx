'use client';
// GlowMark: a logo drawn as outlines, with a soft light that drifts along it and follows the pointer.
// Reverse-engineered from UNAVI's sign-in mark (app/components/UnaviMarkGlow.tsx) and made reusable.
// No dependencies, about 1 kB. The light is an SVG radial gradient whose centre is moved each frame by writing
// two attributes directly: React never re-renders. The loop stops when the mark is off screen or the tab is hidden,
// and reduced-motion users get a fixed light.
import { useEffect, useRef } from 'react';

export type GlowMarkProps = {
  /** SVG path data, one entry per shape of the logo, in the logo's own units. */
  paths: string[];
  /** viewBox with a margin around the logo so the light is not clipped, e.g. "-12 -12 164 198". */
  viewBox: string;
  /** Accessible name, usually the product name. */
  label: string;
  /** Where the light rests and how far it roams, in logo units: centre x, centre y, reach x, reach y. */
  drift?: { cx: number; cy: number; rx: number; ry: number };
  /** Radius of the light, in logo units. */
  radius?: number;
  /** How long the pointer must rest before the light drifts on its own again, ms. */
  restAfter?: number;
  /** Fraction of the remaining distance covered each frame (0.05 slow, 0.15 snappy). */
  ease?: number;
  className?: string;
};

export default function GlowMark({
  paths, viewBox, label, drift, radius = 90, restAfter = 2000, ease = 0.08, className = 'glow-mark',
}: GlowMarkProps) {
  const svg = useRef<SVGSVGElement>(null);
  const light = useRef<SVGRadialGradientElement>(null);
  const [vx, vy, vw, vh] = viewBox.split(/[ ,]+/).map(Number);
  const d = drift ?? { cx: vx + vw / 2, cy: vy + vh / 2, rx: vw / 2, ry: vh / 2 };
  const id = useRef(`glow-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    const el = svg.current, grad = light.current;
    if (!el || !grad || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const roam = (t: number) => ({ x: d.cx + d.rx * Math.sin(t / 2600), y: d.cy + d.ry * Math.sin(t / 1700) }); // slow figure of eight
    let raf = 0, visible = true, pointer: { x: number; y: number } | null = null, lastMove = -Infinity;
    let cur = { x: d.cx - d.rx * 0.6, y: d.cy + d.ry * 0.5 };

    const onMove = (e: PointerEvent) => {
      const m = el.getScreenCTM(); if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      pointer = { x: p.x, y: p.y }; lastMove = performance.now();
    };
    const tick = (now: number) => {
      const target = pointer && now - lastMove < restAfter ? pointer : roam(now);
      cur = { x: cur.x + (target.x - cur.x) * ease, y: cur.y + (target.y - cur.y) * ease };
      grad.setAttribute('cx', cur.x.toFixed(2)); grad.setAttribute('cy', cur.y.toFixed(2));
      raf = requestAnimationFrame(tick);
    };
    const run = () => { cancelAnimationFrame(raf); if (visible && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    io.observe(el);
    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', run);
    run();
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', run); };
  }, [d.cx, d.cy, d.rx, d.ry, restAfter, ease]);

  return (
    <svg ref={svg} className={className} viewBox={viewBox} role="img" aria-label={label}>
      <defs>
        <radialGradient ref={light} id={id} gradientUnits="userSpaceOnUse" cx={d.cx - d.rx * 0.6} cy={d.cy + d.ry * 0.5} r={radius}>
          <stop offset="0" stopColor="var(--glow-core)" />
          <stop offset="0.45" stopColor="var(--glow-mid)" />
          <stop offset="1" stopColor="var(--glow-core)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill="none" strokeLinejoin="miter">
        {paths.map((p, i) => <path key={'b' + i} d={p} className="glow-mark-base" />)}
        {paths.map((p, i) => <path key={'l' + i} d={p} className="glow-mark-light" stroke={`url(#${id})`} />)}
      </g>
    </svg>
  );
}
