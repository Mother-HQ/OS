// The logo as separate closed shapes, in the logo's own units. Replace with the product's mark.
// Example below: UNAVI's "U" in four segments (public/brand/unavi-mark.svg, 140 × 174 units).
// The viewBox adds a 12-unit margin on every side so the light's edge is never clipped.
export const MARK_PATHS: string[] = [
  'M0 0L0 104A70 70 0 0 0 3.625 126.234L28.279 117.976A44 44 0 0 1 26 104L26 0Z',
  'M7.947 136.394A70 70 0 0 0 113.966 158.47L97.636 138.238A44 44 0 0 1 30.995 124.362Z',
  'M121.984 150.879A70 70 0 0 0 140 104L140 66.611L114 66.611L114 104A44 44 0 0 1 102.676 133.467Z',
  'M140 57.611L140 0L114 0L114 57.611Z',
];
export const MARK_VIEWBOX = '-12 -12 164 198';
