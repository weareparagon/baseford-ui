# Row Selection

Shift-click ranges that tick in sequence, and a bulk bar that rises with a rolling count.

```bash
npx shadcn@latest add weareparagon/baseford-ui/row-selection
```

Source: [components/ui/row-selection.tsx](../components/ui/row-selection.tsx)

## Usage

```tsx
import { BulkAction, RowSelectionTable } from "@/components/ui/row-selection";

<RowSelectionTable
  caption="Ground segment files"
  rows={files}
  getRowId={(f) => f.id}
  getRowLabel={(f) => f.name}
  noun={{ one: "file", other: "files" }}
  columns={[
    { key: "name", header: "Name" },
    { key: "size", header: "Size", numeric: true },
  ]}
  actions={({ selected, clear }) => (
    <BulkAction variant="danger" onAction={() => deleteFiles(selected).then(clear)}>
      Delete
    </BulkAction>
  )}
/>
```

## Props

### RowSelectionTable

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `SelectionColumn<T>[]` |  | key, header, cell, numeric, width and className per column. The checkbox column is added for you. |
| `rows` (required) | `T[]` |  | The rows, in display order. Ranges follow this order. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id per row; selection is a list of these. |
| `caption` (required) | `string` |  | Names the table for screen readers. |
| `getRowLabel` | `(row: T) => string` |  | Names each checkbox, "Select q3-forecast.xlsx". Defaults to the id. |
| `selected` | `string[]` |  | Selected ids, when controlled. |
| `defaultSelected` | `string[]` | `[]` | Starting selection, when uncontrolled. |
| `onSelectedChange` | `(ids: string[]) => void` |  | Called with the new selection, in row order. |
| `actions` | `({ selected, clear }) => ReactNode` |  | The bulk actions. The bar appears only when this is given and something is selected. |
| `noun` | `{ one: string; other: string }` |  | Makes the bar say "3 files selected" and "1 file selected". |
| `rowClickSelects` | `boolean` | `true` | Pressing a row toggles it. Links, buttons and inputs inside the row keep their own click. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown inside the body when there are no rows. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `minWidth` | `number` |  | Below this width the table scrolls sideways, with edge shadows. |

### BulkAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onAction` | `() => void \| Promise<unknown>` |  | Runs the action. Return a promise and the button holds a spinner at the same width until it settles. |
| `icon` | `ReactNode` |  | A 14px icon. In a narrow table only the icon shows; the label stays for screen readers. |
| `variant` | `"default" \| "danger"` | `"default"` | Danger colors destructive actions. |

### useRowSelection

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ids` (required) | `string[]` |  | Every selectable id in display order. Returns { selected, count, all, isSelected, toggle(id, { range }), toggleAll, clear }. |
| `selected / defaultSelected / onSelectedChange` | `string[]` |  | Controlled or uncontrolled, as on the table. |

## Behavior

- Shift-click (or Shift+Space) applies the pressed row's new state to every row between it and the last one toggled, so ranges can select and deselect.
- The header box goes mixed for a partial selection; pressing it then selects everything, and only a full selection clears. ⌘A or Ctrl+A inside the table selects every row; Esc clears.
- Rows that disappear drop out of the selection on their own, so the count never includes something you can no longer see.
- The table reserves room under the last row while the bar is up, so the bar never covers a row you can't scroll to. When the bar closes with focus in it, focus moves to select-all rather than the page.

## Motion

- A shift-range ticks row by row from the anchor, 18ms apart and capped at eight steps, so you can see which way the range ran. Each tick draws its path in 220ms on the expo ease-out.
- The bar rises 16px from 0.96 on the snappy spring and leaves in 140ms; the count rolls instead of swapping. Selected rows gain a 2px leading edge that grows from the center in 200ms.
- Removed rows fade in 140ms and the rows below spring up to close the gap. Reduced motion keeps the fades and drops the travel, stagger and path drawing.

## Accessibility

- Each row's checkbox is named after the row, "Select board-deck-september.pdf"; the header box is "Select all rows" with a mixed state.
- Pressing a row moves focus to its checkbox without a ring, so Space, Shift+Space and Esc carry on from where the pointer was.
- The bar is a toolbar after the table in tab order, and a polite live region announces "3 files selected".
