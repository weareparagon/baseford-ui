# Expandable Rows

Rows open a detail panel that grows from beneath them and scrolls itself into view.

```bash
npx shadcn@latest add weareparagon/baseford-ui/expandable-rows
```

Source: [components/ui/expandable-rows.tsx](../components/ui/expandable-rows.tsx)

## Usage

```tsx
import { ExpandableRows } from "@/components/ui/expandable-rows";

<ExpandableRows
  caption="Work orders, Hangar 2"
  rows={workOrders}
  getRowId={(d) => d.id}
  getRowLabel={(d) => d.message}
  columns={[
    { key: "message", header: "Discrepancy" },
    { key: "duration", header: "Labor", numeric: true },
  ]}
  renderDetail={(d) => <TaskSteps steps={d.steps} />}
/>
```

## Props

### ExpandableRows

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `ExpandableColumn<T>[]` |  | key, header, cell, numeric, width and className per column. The toggle column is added for you. |
| `rows` (required) | `T[]` |  | The rows. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id per row. |
| `renderDetail` (required) | `(row: T) => ReactNode` |  | The panel for a row. Return null and that row gets no toggle. Define it outside render so panels aren't rebuilt on every keystroke. |
| `caption` (required) | `string` |  | Names the table for screen readers. |
| `getRowLabel` | `(row: T) => string` |  | Names each toggle, "Show details for Bump dependencies". Defaults to the id. |
| `expanded` | `string[]` |  | Open row ids, when controlled. |
| `defaultExpanded` | `string[]` | `[]` | Rows open on first paint, without animating. |
| `onExpandedChange` | `(ids: string[]) => void` |  | Called with the open rows after every toggle. |
| `single` | `boolean` | `false` | One row open at a time. Also hides expand all. |
| `rowClickExpands` | `boolean` | `true` | Pressing a row toggles it. Links and buttons inside the row and panel keep their own click. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown inside the body when there are no rows. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `minWidth` | `number` |  | Below this width the table scrolls sideways; open panels stay pinned to the visible width. |

## Behavior

- An open row and its panel share one wash and lose the divider between them, so they read as one object; the divider comes back only once the panel has finished collapsing.
- In a table with a fixed height, a panel that opens below the fold scrolls just far enough to show itself, and never so far that its own row slides under the header.
- The header toggle opens or closes every row that has details. Rows whose renderDetail returns null get no toggle and ignore clicks.
- When the table scrolls sideways on a phone, the panel pins to the visible width instead of running past the edge.

## Motion

- Height grows from 0 to its content in 280ms on the in-out quart curve, since the rows below are moving on screen; it collapses in 200ms.
- The content trails the height by 60ms, fading in and settling 6px, so it reads as revealed rather than squeezed. The chevron turns 90° in 200ms on the expo ease-out.
- Reduced motion opens and closes at once with a 150ms fade on the content; nothing slides.

## Accessibility

- Each toggle is a button with aria-expanded, aria-controls on the open panel, and a label naming the row.
- Enter or Space toggles; Right opens and Left closes, as in a tree. The panel is a labeled region that follows its row in reading and tab order.
- Pressing a row moves focus to its toggle without a ring, so the arrow keys carry on from where the pointer was.
