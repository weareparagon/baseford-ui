# Waterfall Chart

Floating steps from a start to an end total, hatched and arrowed by direction.

```bash
npx shadcn@latest add weareparagon/baseford-ui/waterfall-chart
```

Source: [components/ui/waterfall-chart.tsx](../components/ui/waterfall-chart.tsx)

## Usage

```tsx
import { WaterfallChart } from "@/components/ui/waterfall-chart";

<WaterfallChart
  label="Status of funds, O&M 2020A, FY26"
  data={[
    { label: "Enacted", value: 48_600_000, kind: "total" },
    { label: "Transfers in", value: 3_200_000 },
    { label: "Withheld", value: -2_450_000 },
    { label: "Available", kind: "subtotal" },
    { label: "Obligated", value: -31_800_000 },
    { label: "Free balance", kind: "total" },
  ]}
  formatValue={(v) => usd.format(v)}
/>
```

## Props

### WaterfallChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `{ label: string; value?: number; kind?: "delta" \| "total" \| "subtotal" }[]` |  | Steps in order. A delta adds its value to the running total. A total with a value restarts the running total there; a total or subtotal without one reports it. |
| `label` (required) | `string` |  | Names the chart for screen readers and captions the data table. |
| `height` | `number` | `220` | Plot height in pixels. |
| `increase` | `"neutral" \| "good" \| "bad"` | `"neutral"` | What an increase means. good colors increases success and decreases danger; bad reverses it for cost, scrap and losses. |
| `formatValue` | `(value: number) => string` |  | Ticks, labels, tooltip and table. Defaults to compact numbers in the reader's locale. |
| `valueLabels` | `boolean` | `true` | Print each step's value at its bar. Hidden automatically when the columns are narrower than the labels. |
| `legend` | `boolean` | `true` | The key above the plot: total, increase, decrease. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Grow the bars in step order the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

### computeWaterfall

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(data)` | `(WaterfallStep[]) => WaterfallBar[]` |  | Each step's start, end, signed delta and the running total after it, for tables or exports that must agree with the chart. |

## Behavior

- Totals and subtotals stand on the zero line as solid bars; deltas float from the running total and a hairline carries each bar's end level across to the next. The axis always includes zero.
- Direction never depends on color: decreases are hatched and outlined, every label carries a sign and an arrow, and the tooltip says Increase or Decrease.
- Step names wrap to two lines, then tilt when a single word is wider than its column; value labels drop out together when they would collide, and the tooltip still has them.
- A decrease is labeled below its bar unless that would run into the axis labels. A zero step keeps a 1.5px sliver so it can be hovered and focused.

## Motion

- First view grows each bar from its starting level, 240ms on the expo ease-out and 30ms apart, capped so the whole chart is drawn within 400ms; connectors and labels fade in behind their bar.
- New data morphs bars, connectors, ticks and labels together over 300ms in-out. The tooltip glides between columns on the follow spring and jumps for the keyboard.
- Reduced motion renders every change at once and keeps only the 140ms tooltip fade.

## Accessibility

- A labeled group with one tab stop; each bar is an image named with its step, direction, change and running total.
- Arrow keys move between steps, Home and End jump, Escape drops the focus mark; the focused column gets a drawn ring and its tooltip.
- A visually hidden table lists every step with its type, change and running total.
