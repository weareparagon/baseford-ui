# Sortable Table

Headers cycle through both directions and back, rows spring into their new order.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sortable-table
```

Source: [components/ui/sortable-table.tsx](../components/ui/sortable-table.tsx)

## Usage

```tsx
import { SortableTable } from "@/components/ui/sortable-table";

<SortableTable
  caption="Fleet status"
  rows={fleet}
  getRowId={(r) => r.id}
  defaultSort={{ column: "status", direction: "asc" }}
  columns={[
    { key: "issue", header: "Open discrepancy" },
    { key: "flown", header: "Last flown", firstDirection: "desc" },
    { key: "hours", header: "To 100-hr", numeric: true, cell: (r) => `${r.hours} h` },
  ]}
/>
```

## Props

### SortableTable

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `SortableColumn<T>[]` |  | What each column shows, how it sorts and how it aligns. |
| `rows` (required) | `T[]` |  | The data, in its natural order. Clearing the sort returns to it. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id, so each row can be followed to its new place. |
| `caption` (required) | `string` |  | Names the table for screen readers. |
| `sort` | `{ column: string; direction: "asc" \| "desc" } \| null` |  | The current sort, when controlled. null is unsorted. |
| `defaultSort` | `SortState` | `null` | The starting sort, when uncontrolled. |
| `onSortChange` | `(sort: SortState) => void` |  | Called with the next sort on every header press. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `loading` | `boolean` | `false` | Skeleton rows when there's no data yet; a hairline under the header when refreshing data already shown. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown inside the body when there are no rows. |
| `minWidth` | `number` |  | Below this width the table scrolls sideways, with edge fades, instead of crushing columns. |
| `animateLimit` | `number` | `80` | Past this many rows the reorder is instant. |

### SortableColumn

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `key` (required) | `string` |  | Unique per table. Also the field read from each row by default. |
| `header` (required) | `ReactNode` |  | The header label. |
| `cell` | `(row: T) => ReactNode` |  | What the cell renders. Defaults to row[key]. |
| `sortValue` | `(row: T) => string \| number \| Date \| boolean \| null` |  | What the column sorts by, when it differs from what it shows (a status by urgency, a name by surname). |
| `numeric` | `boolean` | `false` | Right-aligned tabular figures; the first press sorts high to low. |
| `firstDirection` | `"asc" \| "desc"` |  | Direction of the first press. Dates usually want "desc". |
| `sortable` | `boolean` | `true` | Set false for columns that shouldn't sort. |
| `width` | `number \| string` |  | Column width. |
| `label` | `string` |  | Plain words for the announcement when header isn't a string. |

### useSortedRows

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(rows, columns, sort)` | `(T[], SortableColumn<T>[], SortState) => T[]` |  | The sorting on its own: stable, natural for text, empty values last. Pair with nextSort(sort, column) for the header cycle. |

## Behavior

- Each header cycles first direction, the other direction, then back to the rows' own order. Numbers start high to low, text starts A to Z.
- The sort is stable and natural: ties keep their original order, "VMC-9" comes before "VMC-10", and empty values stay at the bottom whichever way you sort.
- Refreshing with rows on screen keeps them and the sort in place; only a hairline under the header moves. Skeletons appear only when there is nothing to show yet.
- On a narrow screen the table scrolls sideways past minWidth, with a fade on whichever edge hides more columns.

## Motion

- Rows travel to their new place on the soft spring (260 stiffness, 28 damping). Rows moving up pass over rows moving down, so the one bound for the top is never buried mid-flight.
- The arrow turns over on the snappy spring rather than swapping icons; on hover an inactive header shows a faint arrow previewing its first direction.
- The header gains a soft edge once rows scroll beneath it. Reduced motion reorders instantly and flips the arrow without turning; the order and the announcement still change.

## Accessibility

- A real table with a caption and column headers. The sorted header carries aria-sort; the others carry none, as the pattern asks.
- Each sortable header is a button, so Tab reaches it and Enter or Space sorts. The focus ring hugs the label while the whole cell stays pressable.
- A polite live region says "Sorted by Amount, descending" or "Sort cleared" after each press.
