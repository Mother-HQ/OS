// Layout store for DashboardGrid: named layouts ("presets") per screen, kept in localStorage by default.
// Swap `local` for the product's own account store (for UNAVI: /api/layout) without touching the grid.
// Every layout that is read is repaired against the blocks that exist now, so a stored layout survives
// a renamed, removed or newly added block and can never put the grid in an impossible state.

export type GridItem = { i: string; x: number; y: number; w: number; h: number };
export type BlockDef = {
  id: string; title: string; icon?: React.ReactNode;
  w: number; h: number; x?: number; y?: number;           // default size and place, in grid units
  minW?: number; minH?: number; maxW?: number; maxH?: number;
};
export type GridLayoutState = { items: GridItem[]; hidden: string[] };
export type ScreenLayouts = { active: string; layouts: Record<string, GridLayoutState> };

export const DEFAULT_PRESET = 'Default';
const VERSION = 1;
const key = (screen: string) => `grid-layout:v${VERSION}:${screen}`;
const int = (v: unknown, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v as number))) : null);

/** The layout a block list asks for when nothing is saved: blocks flow left to right, wrapping at `cols`. */
export function defaultLayout(blocks: BlockDef[], cols: number): GridLayoutState {
  let x = 0, y = 0, rowH = 0;
  const items = blocks.map((b) => {
    const w = Math.min(b.w, cols);
    if (b.x === undefined && x + w > cols) { x = 0; y += rowH; rowH = 0; }
    const item = { i: b.id, x: b.x ?? x, y: b.y ?? y, w, h: b.h };
    x = item.x + w; rowH = Math.max(rowH, b.h);
    return item;
  });
  return { items, hidden: [] };
}

/** Repair a stored layout: drop unknown blocks, clamp sizes to each block's limits, add blocks that are new since it was saved. */
export function repair(saved: unknown, blocks: BlockDef[], cols: number): GridLayoutState {
  const base = defaultLayout(blocks, cols);
  if (!saved || typeof saved !== 'object') return base;
  const s = saved as Partial<GridLayoutState>;
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const items: GridItem[] = [];
  for (const it of Array.isArray(s.items) ? s.items : []) {
    const b = byId.get((it as GridItem)?.i); if (!b || items.some((x) => x.i === b.id)) continue;
    const w = int((it as GridItem).w, b.minW ?? 1, Math.min(cols, b.maxW ?? cols)), h = int((it as GridItem).h, b.minH ?? 1, b.maxH ?? 200);
    const x = int((it as GridItem).x, 0, cols - 1), y = int((it as GridItem).y, 0, 10_000);
    if (w === null || h === null || x === null || y === null) continue;
    items.push({ i: b.id, x: Math.min(x, cols - w), y, w, h });
  }
  for (const d of base.items) if (!items.some((x) => x.i === d.i)) items.push({ ...d, y: 10_000 }); // new blocks join at the bottom; compaction lifts them
  const hidden = (Array.isArray(s.hidden) ? s.hidden : []).filter((id) => byId.has(id));
  return { items, hidden: [...new Set(hidden)] };
}

/** localStorage persistence. Replace with an account store that has the same three methods. */
export const local = {
  read(screen: string): ScreenLayouts | null {
    try { const v = JSON.parse(localStorage.getItem(key(screen)) ?? 'null'); return v && typeof v.active === 'string' && v.layouts ? v : null; } catch { return null; }
  },
  write(screen: string, value: ScreenLayouts) { try { localStorage.setItem(key(screen), JSON.stringify(value)); } catch { /* full or blocked: the layout lasts for this visit */ } },
  clear(screen: string) { try { localStorage.removeItem(key(screen)); } catch {} },
};
export type LayoutStore = typeof local;
