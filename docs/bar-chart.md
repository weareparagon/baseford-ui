# Bar Chart

Columns or ranked rows that grow in, morph on change and glide a tooltip.

```bash
npx shadcn@latest add weareparagon/baseford-ui/bar-chart
```

Source: [components/ui/bar-chart.tsx](../components/ui/bar-chart.tsx)

## Usage

```tsx
import { BarChart } from "@/components/ui/bar-chart";

<BarChart
  label="Good parts by shift, weeks 36 to 44"
  data={output}
  categoryKey="week"
  series={[
    { key: "s1", label: "Shift 1" },
    { key: "s2", label: "Shift 2" },
  ]}
  stacked
  reference={{ value: 1600, label: "Plan" }}
  formatValue={(v) => `${v} parts`}
/>

<BarChart label="Scrapped parts by cause" data={scrap} categoryKey="cause" series={[{ key: "parts", label: "Parts" }]} layout="horizontal" />
```

## Props

### BarChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per bar or group. |
| `categoryKey` (required) | `keyof T` |  | The field that names each bar: a month, a referrer, a region. |
| `series` (required) | `{ key: string; label: string; className?: string }[]` |  | Which fields to draw. Inks step down in opacity; className sets a color, e.g. "text-info". |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `layout` | `"vertical" \| "horizontal"` | `"vertical"` | Columns up from the x axis, or ranked rows. |
| `stacked` | `boolean` | `false` | Stack series with a 2px gap between segments. Positive values only. |
| `height` | `number` | `220` | Plot height for vertical charts. Horizontal charts grow with their rows. |
| `rowHeight` | `number` | `28` | Row height for horizontal charts. |
| `formatValue` | `(value: number) => string` |  | Ticks, labels and tooltip. Defaults to compact numbers in the reader's locale. |
| `formatCategory` | `(category: string) => string` |  | Formats category labels. |
| `valueLabels` | `boolean` |  | Print values at the bar ends. On by default for horizontal, which then drops its axis. |
| `reference` | `{ value: number; label: string }` |  | A target or average line, labeled in the margin. |
| `onBarClick` | `(datum: T, index: number) => void` |  | Bars become buttons, for drilling down or filtering. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown inside the plot when data is empty. |
| `legend` | `boolean` |  | A key above the plot. On by default with two or more series. |
| `animated` | `boolean` | `true` | Grow from the baseline the first time it scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

### niceTicks

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(min, max, count?)` | `(number, number, number) => number[]` |  | Round tick values that cover the range and include zero. Useful for matching axes across charts. |

## Behavior

- Bars cap at 24px (16px for rows) and leave the rest of the band as air; the whole band is the hover and tap target, not just the painted bar.
- Category labels thin to every second or third when they would collide; on a narrow horizontal chart the names move above their bars instead of truncating.
- The tooltip sits beside a column on the side with more room so it never covers the bar it describes; rows that print their own value skip it.
- A tap pins the tooltip on touch until the next tap outside. Refreshing keeps the last data on screen at half opacity; no data shows a skeleton, then the empty line.

## Motion

- First view grows each bar from the baseline, 600ms on the expo ease-out, 40ms apart and capped at the eighth bar.
- New data morphs every bar, gridline, tick and the reference line together, 450ms in-out, so the grid never disagrees with the bars mid-flight.
- The tooltip glides between bars on the follow spring and jumps for the keyboard. Reduced motion renders every change at once and keeps the 140ms tooltip fade.

## Accessibility

- The chart is a labeled group with one tab stop; each bar is an image (or a button with onBarClick) named with its category and every series value.
- Arrow keys move between bars, Home and End jump, Enter and Space activate, and the focused bar gets a drawn ring and its tooltip.
- Values never rely on color alone: the legend, tooltip rows and direct labels carry every series name.
