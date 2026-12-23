# Sticky Columns

Pinned columns, header and totals whose edges shade only while something hides beneath.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sticky-columns
```

Source: [components/ui/sticky-columns.tsx](../components/ui/sticky-columns.tsx)

## Usage

```tsx
import { StickyColumns } from "@/components/ui/sticky-columns";

<StickyColumns
  caption="Energy by row, MWh"
  rows={rows}
  getRowId={(r) => r.id}
  className="max-h-96"
  columns={[
    { key: "name", header: "Row", pin: "start", width: 184 },
    ...months.map((m, i) => ({ key: m, header: m, numeric: true, width: 88, cell: (r) => mwh(r.months[i]) })),
    { key: "total", header: "Year", pin: "end", width: 104, numeric: true, cell: (r) => mwh(sum(r.months)) },
  ]}
/>
```

## Props

### StickyColumns

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `StickyColumn<T>[]` |  | key, header, cell, numeric, width, pin, footer and className per column. |
| `rows` (required) | `T[]` |  | The rows. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id per row. |
| `caption` (required) | `string` |  | Names the table and its scroll region. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown, pinned to the left, when there are no rows. |

### StickyColumn

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pin` | `"start" \| "end"` |  | Keep the column in view. Several can pin to each side; they stack in order. |
| `width` | `number` |  | Pixel width. Required for pinned columns; unpinned columns default to 120 for the table's minimum width. |
| `footer` | `(rows: T[]) => ReactNode` |  | A cell in the sticky footer row. The row appears when any column has one. |
| `numeric` | `boolean` | `false` | Right-aligned tabular figures. |

### useScrollEdges

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `()` | `() => { ref, edges, width, onScroll }` |  | Which sides of a scroll container have hidden content (start, end, top, bottom), for shading any edge you like. |

## Behavior

- At rest a pinned column reads as part of the table. Its edge gains a hairline and a shade only while columns are actually hidden beneath it, so the start edge appears once you scroll and the end edge disappears when you reach the last column.
- The header, the first column and a totals footer all stay put; the corners sit above both so nothing slides over them.
- Scroll padding matches the pinned widths, so a focused link or a found word scrolls into view clear of the pinned columns instead of behind them.
- When pins would take more than 60% of the visible width, as on a phone, end pins let go first, then every start pin after the first.

## Motion

- Edge shades fade in and out over 200ms as scrolling crosses a boundary; nothing moves but opacity, so it costs nothing while scrolling.
- The header and footer shades are drawn per cell as short gradients, so the seams between cells meet cleanly. Reduced motion makes the fades instant.

## Accessibility

- The scroll container is a labeled region with a tab stop, so the table scrolls sideways with the arrow keys; it shows a focus ring when reached by keyboard.
- The first column is a row header, so screen readers name the account as they read each figure. Column headers are real th cells with scope.
