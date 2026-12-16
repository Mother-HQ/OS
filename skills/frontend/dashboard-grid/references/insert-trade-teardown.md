# insert.trade room terminal: how the panel grid works

Read from the live page (app.insert.trade, a room view) on 15 Dec 2026, in the owner's signed-in Chrome, with read-only DOM and stylesheet inspection. One drag was started and returned to its starting cell before release; the layout was identical afterwards.

## Library and grid
- **react-grid-layout** (MIT). DOM shows `.react-grid-layout`, `.react-grid-item … react-draggable cssTransforms react-resizable`, `.react-grid-placeholder` during a drag.
- **16 columns**, **35 px rows**, **8 px margins and container padding** (from the item sizes on a 1,690 px container, and from the cell overlay: 97.1 px cells at a 105.1 px pitch).
- Items are positioned with `transform: translate(x, y)` and fixed width and height (the library's default CSS-transform strategy).
- Six blocks, each tagged `data-room-block`: stream, chart, orderbook, account, trade, chat. Example sizes: chart 8 × 16 cells, trade 4 × 10, chat 4 × 6.

## Interaction
- **Drag handle:** the panel header, `header.drag-handle.cursor-move`, 56 px high.
- **Resize handles:** bottom-left and bottom-right (`react-resizable-handle-sw`, `-se`).
- **Edit look, all CSS, no React state:**
  - `.react-grid-layout:has(.react-draggable-dragging, .resizing) .react-grid-item:not(.react-draggable-dragging) { background: var(--color-base-300) }`
  - the same selector hides every child except `.block-type-icon` (`opacity: 0`) and shows the icon (`opacity: 1`);
  - the moving item gets a translucent primary colour, derived with `oklch(from var(--color-primary) …)`.
  - Panel content stays mounted: the chart canvas, order book and chat keep running underneath.
- **Cell overlay while dragging:** an absolutely positioned layer (`absolute inset-0 pointer-events-none z-10`, padding 8 px) with 256 rounded, bordered cells (16 columns × 16 rows). It exists only during the drag.
- A remove-block button appears at the bottom centre of each panel.

## Layout menu ("Layout" button)
- Blocks: one row per block, showing which are active (toggle to show or hide).
- Rigs: named layouts ("Room", "New rig", "Add room rig").
- Lock (padlock), Reset layout, Reset all rigs.
