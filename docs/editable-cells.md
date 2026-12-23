# Editable Cells

Spreadsheet cells that edit in place, validate per cell and flash when saved.

```bash
npx shadcn@latest add weareparagon/baseford-ui/editable-cells
```

Source: [components/ui/editable-cells.tsx](../components/ui/editable-cells.tsx)

## Usage

```tsx
import { EditableCells } from "@/components/ui/editable-cells";

<EditableCells
  caption="Spares order, Hangar 2"
  rows={lines}
  getRowId={(l) => l.id}
  getRowLabel={(l) => l.item}
  columns={[
    { key: "item", header: "Item", validate: (v) => (!v ? "Enter a name" : null) },
    {
      key: "qty",
      header: "Qty",
      numeric: true,
      parse: Number,
      validate: (v) => (Number.isInteger(v) && v > 0 ? null : "Enter a whole number"),
    },
  ]}
  onCellChange={({ rowId, key, value }) => save(rowId, { [key]: value })}
/>
```

## Props

### EditableCells

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `EditableColumn<T>[]` |  | One per field. See EditableColumn. |
| `rows` (required) | `T[]` |  | The data. The grid never edits it directly; it asks through onCellChange. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id per row. |
| `caption` (required) | `string` |  | Names the grid for screen readers. |
| `onCellChange` (required) | `({ rowId, key, value, row }) => void \| Promise<unknown>` |  | Persist one cell and update your rows. Return a promise to show the value as saving; reject with an Error to restore the old value and show its message on the cell. |
| `getRowLabel` | `(row: T) => string` |  | Names the row in the editor's label and in announcements, "Qty, Standing desk". |
| `minWidth` | `number` |  | Below this width the grid scrolls sideways, with edge shadows. |

### EditableColumn

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `key` (required) | `keyof T` |  | The field this column shows and edits. |
| `header` (required) | `ReactNode` |  | Column header. |
| `validate` | `(value, input, row) => string \| null` |  | Return a message to reject a value. It stays in the editor with the message beside the cell. |
| `parse` | `(input: string) => T[key]` |  | Turns typed text into the stored value, e.g. Number. |
| `format` | `(value, row) => ReactNode` |  | How the value reads when not editing, e.g. currency. |
| `toInput` | `(value, row) => string` |  | The text the editor starts from. Also used to skip saves that change nothing. |
| `numeric` | `boolean` | `false` | Right-aligned tabular figures in both states, and a decimal keypad on phones. |
| `editable` | `boolean` | `true` | False makes the column read-only: focusable and copyable, never editable. |
| `width` | `number \| string` |  | Column width. |
| `placeholder` | `string` |  | Shown in empty cells and empty editors. |

## Behavior

- Click a cell, or press Enter or F2, to edit it; typing on a focused cell replaces its contents, and Backspace starts it empty. Enter saves and moves down, Tab saves and moves to the next editable cell, Escape puts the old value back.
- A rejected value keeps the editor open with the message beside it. Click away and the value is kept as a marked draft, never thrown out; editing the cell again picks it up, Escape on it discards it.
- Saves are optimistic: the new value shows at once, dimmed, with a spinner only if the save takes longer than 150ms. A failed save restores the old value and says why on the cell.
- Saving the same text as before does nothing, so tabbing through cells never triggers a request. ⌘C or Ctrl+C copies the focused cell.

## Motion

- One highlight marks the active cell and glides to the next one on the pointer spring (650 stiffness, 45 damping) when you click; arrow keys and Tab move it on the same frame.
- A saved cell washes with the success tint and fades out over 1.1s on the soft ease-out, after a 150ms hold, so you can see what just changed without a toast.
- The editor sits in exactly the box, padding and alignment of the text it replaces, so nothing shifts when editing starts. Reduced motion keeps the fades and drops the glide.

## Accessibility

- A grid with one tab stop: arrows, Home, End, ⌘ or Ctrl with arrows, and Tab move between cells; read-only cells are marked aria-readonly.
- The editor is labeled with column and row, "Unit price, Standing desk"; errors are linked with aria-describedby and set aria-invalid on the cell.
- A polite live region announces saves, errors and copies. Text editors use 16px type on touch screens so phones don't zoom.
