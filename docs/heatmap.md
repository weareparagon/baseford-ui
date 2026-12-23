# Heatmap

A stepped-shade matrix with one gliding focus ring and a key that finds its cells.

```bash
npx shadcn@latest add weareparagon/baseford-ui/heatmap
```

Source: [components/ui/heatmap.tsx](../components/ui/heatmap.tsx)

## Usage

```tsx
import { Heatmap } from "@/components/ui/heatmap";

<Heatmap
  label="Alarms raised by weekday and hour, week 43"
  data={alarms}
  xKey="hour"
  yKey="day"
  valueKey="count"
  rows={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
  valueLabel="Alarms"
  formatX={(hour) => `${hour}:00`}
/>
```

## Props

### Heatmap

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per cell, in any order. A pair with no object, or a null value, draws as missing. |
| `xKey` (required) | `keyof T` |  | The field that picks a cell's column: an hour, a week, a station. |
| `yKey` (required) | `keyof T` |  | The field that picks a cell's row: a weekday, a line, a failure mode. |
| `valueKey` (required) | `keyof T` |  | The numeric field drawn as shade. |
| `label` (required) | `string` |  | Names the grid for screen readers. |
| `columns` | `string[]` |  | Column order. Defaults to the order values first appear in the data. |
| `rows` | `string[]` |  | Row order, top first. Defaults to the order values first appear in the data. |
| `domain` | `[number, number]` |  | The value range the shades cover. Defaults to the data's own, from zero when nothing is negative. Fix it to compare two heatmaps. |
| `steps` | `number` | `5` | How many shades. |
| `tone` | `string` |  | Text-color class for the ink, e.g. "text-danger" when a high value is bad. Defaults to the foreground. |
| `cellHeight` | `number` | `26` | Row height in pixels. Columns share the width. |
| `cellLabels` | `boolean` | `false` | Print each value in its cell when the cells are wide enough to hold the longest one. |
| `valueLabel` | `string` | `"Value"` | What the value counts, for the tooltip and the key. |
| `formatValue` | `(value: number) => string` |  | Tooltip, key and cell labels. Defaults to compact numbers in the reader's locale. |
| `formatX` | `(x: string) => string` |  | Formats column labels. |
| `formatY` | `(y: string) => string` |  | Formats row labels. |
| `legend` | `boolean` | `true` | The shade key under the plot. Hover or press a shade to find its cells. |
| `onCellClick` | `(datum: T, cell: { x: string; y: string; value: number }) => void` |  | Cells become pressable by click, Enter or Space. Not called for missing cells. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown in place of the grid when data is empty. |
| `animated` | `boolean` | `true` | Fade the cells in the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

### heatScale

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(lo, hi, steps?)` | `(number, number, number) => { steps, edges, bucket }` |  | The stepped scale on its own: the edges between shades and a function from a value to its step. |

## Behavior

- Shades are stepped, not continuous: the eye resolves five or six at most, and a step has a range that the key can print and point at.
- A missing cell is a dashed hole, never the lightest shade, so nothing happened and nothing was recorded stay different facts. The tooltip says No data.
- Column labels thin to every second or third when they would collide; the hovered column always names itself and its neighbour steps aside for it.
- Under 8px per column the gaps drop to 1px and the corners tighten. Cell values print only when the longest one fits, so a column never shows half its numbers.
- A tap pins the tooltip on touch until a second tap or a tap outside. Pressing a shade in the key holds its cells lit until it is pressed again.

## Motion

- One ring serves the whole grid: it glides to the cell under the pointer on the follow spring and jumps for the keyboard, with the tooltip riding beside it on the side with more room.
- Cells fade to their shade over 300ms on first view and cross-fade over the same 300ms when the data changes; hovering the key dims the other shades in 150ms.
- Reduced motion drops the glide and the cell fades: every change lands at once, and the tooltip keeps its 140ms fade.

## Accessibility

- A real grid: rows, row headers, column headers and grid cells, each cell named with its row, column and value.
- One tab stop. Arrows move a cell, Home and End go to the row's ends (with Ctrl or Cmd, the grid's corners), Page Up and Page Down to the column's ends, Enter and Space activate, Escape dismisses the tooltip.
- Key swatches are toggle buttons labeled with their range, and the range in focus is announced politely.
