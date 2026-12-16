---
name: mother-dashboard-grid
description: Build a terminal or dashboard whose panels the user can drag by their header, resize from the corners, hide, lock and save as named layouts, like insert.trade's trading room. Use whenever a product needs movable or resizable panels, tabs, widgets or cards, a customisable workspace or trading terminal, "drag to rearrange", "resize the tabs", saved layouts or presets, even if the user does not name a library.
---

# Dashboard grid: drag, resize, hide, lock, save

Reverse-engineered from insert.trade's room terminal (full teardown: `references/insert-trade-teardown.md`) and rebuilt on **react-grid-layout v2.4.0** (MIT). Measured cost: about 36 kB gzipped for the library and these templates together, React not included. The library does the dragging, resizing, snapping and collision; this skill adds the parts that make insert.trade feel fast and finished.

![While dragging: content becomes icons, the cell grid shows](preview.png)

## What the user gets
- Drag a panel by its **header**; others move out of the way (vertical compaction).
- Resize from the **bottom-left or bottom-right corner**; sizes snap to a 16-column, 35 px-row grid with 8 px gaps.
- **Edit look:** while anything moves, every panel shows a large type icon instead of its content, the moving panel is tinted, a faint cell grid shows where things will snap, and a translucent placeholder shows where the panel will land.
- **Layout menu:** show or hide each panel, switch between named layouts and save new ones, lock the layout, reset.
- Layouts persist (this browser by default; swap in the product's account store).

## Why it is built this way
- **Content stays mounted during edits.** The edit look is pure CSS (`:has(.react-draggable-dragging, .resizing)` on the grid). Charts, order books, sockets and scroll positions are not re-created, and React does not re-render panel content on every frame. Toggling a React "editing" state to swap content would re-mount heavy panels and stutter.
- **Save once per gesture.** The layout is written on drag-stop and resize-stop, not on every layout change.
- **Repair on read.** A stored layout is clamped to each panel's limits, unknown panels are dropped and new ones added, so a release that renames or adds a panel never breaks a saved layout (`repair()` in `layout-store.ts`).
- **No page-wide selection hack.** `enableUserSelectHack: false` plus `user-select: none` on the grid avoids restyling the whole page at the start and end of each drag (react-grid-layout's own advice).

## Steps
1. Install the pinned dependency (L2 in Mother's risk map): `npm install react-grid-layout@2.4.0`.
2. Copy `templates/DashboardGrid.tsx`, `dashboard-grid.css` and `layout-store.ts`.
3. Describe the panels:
   ```tsx
   <DashboardGrid screen="terminal" panels={[
     { id: 'chart', title: 'Chart', icon: <ChartIcon/>, w: 8, h: 16, minW: 4, minH: 8, node: <Chart/> },
     { id: 'book',  title: 'Order book', icon: <BookIcon/>, w: 2, h: 16, minW: 2, node: <OrderBook/> },
   ]}/>
   ```
   `w` and `h` are in grid units: with the defaults, 1 column ≈ 1/16 of the width and 1 row = 35 px + 8 px gap.
4. Map the colours to the product's tokens (`--panel`, `--panel-edit`, `--accent`, `--ink`, `--muted`).
5. Persist to the account: implement `read`, `write`, `clear` against the product's store and pass it as `store`. Validate on the server too: ids from a fixed list, integers in range, a cap on items and on named layouts.
6. Controls inside a header (buttons, menus, inputs) do not start a drag; add `.no-drag` to anything else that must not.

## Rules
- **Phones and narrow screens** (under `minWidth`, default 768 px): one column, not editable. Touch dragging inside a scrolling page fights the scroll.
- **Keyboard:** dragging is pointer-only. Keep a keyboard path to the same result: the Layout menu (show and hide, choose a layout, reset) and, where the product has one, a size menu per panel.
- **Reduced motion:** no animated reflow.
- **Panel limits:** set `minW` and `minH` per panel so content never becomes unusable; a chart needs about 4 × 8.

## Using it in an existing product
If the product already saves layouts (UNAVI's `Arrange` keeps an order, S/M/L/F sizes and hidden cards per screen, with named layouts at `/api/layout`), keep that store and its named layouts, and add a grid variant to the stored shape: `{ items: [{ i, x, y, w, h }], hidden }`. Convert old layouts once on read (order plus size → positions on the grid), so members keep what they had. Changing the stored shape is a schema and API change: an L2 decision for the founder.

## Check before merging
- In a browser: drag by the header, resize from both corners, hide and show a panel, save and switch layouts, lock, reload and confirm the layout is kept.
- While dragging: content hidden, icons shown, cell grid visible; after the drop: content back, nothing reloaded (a running chart keeps its state).
- Phone width: one column, no handles.
- Tested on the templates in Chrome (1440 × 900, real mouse): drag by header moved the chart and pushed the others down; while dragging, content opacity 0, icons 1, cell grid and placeholder shown; no panel re-mounted (5 mounts before and after); resize from the corner grew a panel from 352 × 682 to 531 × 811 px; the layout survived a reload; hide, lock (a drag then moves nothing), save as "Scalping", reset and switch all worked; at 390 px wide, one column and the handles hidden.
