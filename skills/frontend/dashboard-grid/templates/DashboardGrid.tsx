'use client';
// DashboardGrid: panels the user can drag by their header, resize from either bottom corner, hide, lock and save as named
// layouts. Reverse-engineered from insert.trade's room terminal (see references/insert-trade-teardown.md) on
// react-grid-layout v2 (MIT). What makes it feel fast:
//   - while anything is dragged or resized, every panel's content goes transparent and a large type icon shows instead,
//     driven purely by CSS :has() (dashboard-grid.css). Charts, order books and sockets stay mounted: nothing re-renders;
//   - a faint cell grid appears only while editing, so users see where a panel will snap;
//   - the layout is saved once, when the drag or resize ends, not on every frame.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import ReactGridLayout, { useContainerWidth, type Layout } from 'react-grid-layout';
import { GridBackground } from 'react-grid-layout/extras';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import './dashboard-grid.css';
import { DEFAULT_PRESET, local, repair, type BlockDef, type GridLayoutState, type LayoutStore, type ScreenLayouts } from './layout-store';

export type Panel = BlockDef & { node: ReactNode; header?: ReactNode };

export type DashboardGridProps = {
  screen: string;                 // storage key for this screen's layouts
  panels: Panel[];
  cols?: number;                  // insert.trade: 16
  rowHeight?: number;             // insert.trade: 35 px
  gap?: number;                   // insert.trade: 8 px between panels and around the edge
  store?: LayoutStore;            // default: this browser (localStorage)
  locked?: boolean;               // start locked
  minWidth?: number;              // below this container width the grid becomes one column and is not editable
};

export default function DashboardGrid({
  screen, panels, cols = 16, rowHeight = 35, gap = 8, store = local, locked: lockedAtStart = false, minWidth = 768,
}: DashboardGridProps) {
  const { width, containerRef, mounted } = useContainerWidth();
  const blocks = useMemo(() => panels.map(({ node, header, ...b }) => b), [panels.map((p) => p.id).join()]);
  const [saved, setSaved] = useState<ScreenLayouts>(() => ({ active: DEFAULT_PRESET, layouts: {} }));
  const [state, setState] = useState<GridLayoutState>(() => repair(null, blocks, cols));
  const [editing, setEditing] = useState(false);
  const [locked, setLocked] = useState(lockedAtStart);
  const narrow = mounted && width < minWidth;
  const loaded = useRef(false);

  // Read once: the active saved layout, repaired against today's panels.
  useEffect(() => {
    const s = store.read(screen);
    if (s) { setSaved(s); setState(repair(s.layouts[s.active], blocks, cols)); }
    loaded.current = true;
  }, [screen]);

  const persist = useCallback((next: GridLayoutState, preset = saved.active) => {
    const value = { active: preset, layouts: { ...saved.layouts, [preset]: next } };
    setSaved(value); store.write(screen, value);
  }, [saved, screen, store]);

  const visible = state.items.filter((it) => !state.hidden.includes(it.i));
  const commit = (layout: Layout) => {
    const items = state.items.map((it) => { const n = layout.find((l) => l.i === it.i); return n ? { i: it.i, x: n.x, y: n.y, w: n.w, h: n.h } : it; });
    const next = { ...state, items }; setState(next); persist(next);
  };
  const toggle = (id: string) => { const hidden = state.hidden.includes(id) ? state.hidden.filter((h) => h !== id) : [...state.hidden, id]; const next = { ...state, hidden }; setState(next); persist(next); };
  const choose = (name: string) => { const next = repair(saved.layouts[name], blocks, cols); setState(next); persist(next, name); };
  const saveAs = (name: string) => { const n = name.trim().slice(0, 40); if (n) persist(state, n); };
  const reset = () => { const next = repair(null, blocks, cols); setState(next); persist(next); };

  const byId = useMemo(() => new Map(panels.map((p) => [p.id, p])), [panels]);
  // Children are memoised by layout membership so a drag never re-creates panel content.
  const children = useMemo(() => visible.map((it) => {
    const p = byId.get(it.i)!;
    return (
      <section key={it.i} className="dg-panel" data-block={it.i} aria-label={p.title}>
        <header className="dg-panel__head drag-handle">{p.header ?? <span className="dg-panel__title">{p.title}</span>}</header>
        <div className="dg-panel__body">{p.node}</div>
        <div className="dg-panel__icon" aria-hidden="true">{p.icon ?? p.title.slice(0, 1)}</div>
      </section>
    );
  }), [visible.map((v) => v.i).join(), byId]);

  const editable = !locked && !narrow;
  return (
    <div className="dg" data-editing={editing || undefined} data-locked={locked || undefined}>
      <LayoutMenu panels={panels} hidden={state.hidden} onToggle={toggle} presets={Object.keys(saved.layouts)} active={saved.active}
        onChoose={choose} onSaveAs={saveAs} onReset={reset} locked={locked} onLock={() => setLocked(!locked)} />
      <div ref={containerRef} className="dg__surface">
        {mounted && editing && !narrow && (
          <GridBackground className="dg__cells" width={width} cols={cols} rowHeight={rowHeight} margin={[gap, gap]}
            containerPadding={[gap, gap]} rows="auto" height={Math.max(...visible.map((v) => v.y + v.h), 1) * (rowHeight + gap) + 400}
            color="rgba(255,255,255,0.025)" borderRadius={6} />
        )}
        {mounted && (
          <ReactGridLayout
            className="dg__grid"
            width={width}
            layout={narrow ? visible.map((it, k) => ({ ...it, x: 0, y: k * it.h, w: 1, static: true })) : visible.map((it) => {
              const b = byId.get(it.i)!; return { ...it, minW: b.minW, minH: b.minH, maxW: b.maxW, maxH: b.maxH };
            })}
            gridConfig={{ cols: narrow ? 1 : cols, rowHeight, margin: [gap, gap], containerPadding: [gap, gap] }}
            dragConfig={{ enabled: editable, handle: '.drag-handle', cancel: 'button, a, input, select, textarea, [contenteditable], .no-drag', threshold: 3, enableUserSelectHack: false }}
            resizeConfig={{ enabled: editable, handles: ['sw', 'se'] }}
            onDragStart={() => setEditing(true)}
            onResizeStart={() => setEditing(true)}
            onDragStop={(layout) => { setEditing(false); commit(layout); }}
            onResizeStop={(layout) => { setEditing(false); commit(layout); }}
          >
            {children}
          </ReactGridLayout>
        )}
      </div>
    </div>
  );
}

/** The "Layout" menu: show or hide each panel, switch or save named layouts, lock, reset. */
function LayoutMenu(p: {
  panels: Panel[]; hidden: string[]; onToggle(id: string): void; presets: string[]; active: string;
  onChoose(name: string): void; onSaveAs(name: string): void; onReset(): void; locked: boolean; onLock(): void;
}) {
  const [open, setOpen] = useState(false), [name, setName] = useState('');
  const presets = p.presets.length ? p.presets : [p.active];
  return (
    <div className="dg-menu">
      <button type="button" className="dg-menu__button" aria-expanded={open} onClick={() => setOpen(!open)}>Layout</button>
      {open && (
        <div className="dg-menu__panel" role="dialog" aria-label="Layout" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <div className="dg-menu__row">
            <strong>Panels</strong>
            <button type="button" onClick={p.onLock} aria-pressed={p.locked}>{p.locked ? 'Unlock layout' : 'Lock layout'}</button>
          </div>
          {p.panels.map((x) => (
            <label key={x.id} className="dg-menu__item">
              <input type="checkbox" checked={!p.hidden.includes(x.id)} onChange={() => p.onToggle(x.id)} /> {x.title}
            </label>
          ))}
          <strong>Layouts</strong>
          {presets.map((n) => (
            <button key={n} type="button" className="dg-menu__item" aria-current={n === p.active} onClick={() => p.onChoose(n)}>{n}</button>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); p.onSaveAs(name); setName(''); }} className="dg-menu__row">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New layout name" maxLength={40} aria-label="New layout name" />
            <button type="submit">Save</button>
          </form>
          <button type="button" onClick={p.onReset}>Reset this layout</button>
        </div>
      )}
    </div>
  );
}
