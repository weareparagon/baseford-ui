# Column Manager

Show, hide and drag columns into order while the table rearranges live.

```bash
npx shadcn@latest add weareparagon/baseford-ui/column-manager
```

Source: [components/ui/column-manager.tsx](../components/ui/column-manager.tsx)

## Usage

```tsx
import { ColumnManager, useColumnManager } from "@/components/ui/column-manager";

const { columns, setColumns, visible } = useColumnManager([
  { id: "machine", label: "Machine", locked: true },
  { id: "status", label: "Status" },
  { id: "program", label: "Program", visible: false },
]);

<ColumnManager value={columns} onValueChange={setColumns} />

// Render the table from `visible`, in order.
```

## Props

### ColumnManager

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `ColumnItem[]` |  | Every column, in order, each { id, label, visible?, locked? }. Controlled. |
| `defaultValue` | `ColumnItem[]` |  | Starting columns when uncontrolled. |
| `onValueChange` | `(columns: ColumnItem[]) => void` |  | Called on every toggle and every move, with the full list. |
| `resetTo` | `ColumnItem[]` |  | What Reset restores. Defaults to the columns on first render. |
| `label` | `string` | `"Columns"` | Trigger label, followed by a rolling shown/total count. |
| `iconOnly` | `boolean` | `false` | Square trigger; a dot marks when any column is hidden. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px trigger. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Preferred side for the popover. |
| `align` | `"start" \| "center" \| "end"` | `"end"` | Alignment against the trigger. Put the trigger where the popover won't cover the columns that change. |
| `searchThreshold` | `number` | `9` | Column count at which a filter field appears. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the popover. |
| `popupClassName` | `string` |  | Classes for the popover surface. |

### ColumnManagerPanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value / defaultValue / onValueChange` | `ColumnItem[]` |  | The same list without the popover, for a sheet or a settings page. |
| `title` | `ReactNode` | `"Columns"` | Heading above the list. |
| `resetTo` | `ColumnItem[]` |  | What Reset restores. |
| `searchThreshold` | `number` | `9` | Column count at which a filter field appears. |

### useColumnManager

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `initial` (required) | `ColumnItem[]` |  | Returns { columns, setColumns, visible }; visible is ordered with pinned columns first. |

## Behavior

- Locked columns are pinned to the start with a lock: always shown, never draggable.
- The last visible column can't be unticked, so the table never collapses to an empty box.
- With nine or more columns a filter field appears; while it filters, dragging is off because reordering a partial list is ambiguous. Escape clears the filter before it closes the popover.
- Show all and Reset sit in a fixed footer and disable themselves when they would do nothing.

## Motion

- A dragged row lifts to 1.02 with the popover shadow; its neighbors make room on the snappy spring (520/38) and it settles on the same spring when released.
- In the table, cells glide to their new column on the soft spring (260/28) with layout="position" so text never stretches; a new column fades in 200ms after an 80ms wait for room, a removed one pops out of the grid and fades in 100ms.
- The tick draws in 220ms on the expo ease-out and the shown count rolls. Reduced motion moves rows and cells instantly and keeps plain fades.

## Accessibility

- Each row is a labeled checkbox; the whole row is its hit target.
- Drag handles are buttons: Space picks up, arrows move, Space drops, Escape puts it back (and the popover stays open). Alt+arrows move without picking up.
- Every pick-up, move, drop and cancel is announced with its position in a polite live region.
