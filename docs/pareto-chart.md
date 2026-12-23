# Pareto Chart

Ranked bars with a cumulative line, the 80% cut and the vital few bracketed.

```bash
npx shadcn@latest add weareparagon/baseford-ui/pareto-chart
```

Source: [components/ui/pareto-chart.tsx](../components/ui/pareto-chart.tsx)

## Usage

```tsx
import { ParetoChart } from "@/components/ui/pareto-chart";

<ParetoChart
  label="Unplanned downtime by cause, line 3, week 47"
  data={downtime}
  categoryKey="cause"
  valueKey="minutes"
  minShare={0.03}
  formatValue={(v) => `${v} min`}
/>
```

## Props

### ParetoChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per cause, in any order. The chart sorts it. |
| `categoryKey` (required) | `keyof T` |  | The field that names each cause. |
| `valueKey` (required) | `keyof T` |  | The field that holds its count, minutes or cost. |
| `label` (required) | `string` |  | Names the chart for screen readers and captions the data table. |
| `threshold` | `number` | `0.8` | The cumulative share that separates the vital few from the rest. |
| `maxBars` | `number` |  | Keep at most this many bars, folding the smallest into one. |
| `minShare` | `number` |  | Fold categories below this share of the total (0 to 1). |
| `otherLabel` | `string` | `"Other"` | Name of the folded bar. Always last, never one of the vital few. |
| `vitalLabel` | `string` | `"Vital few"` | The words on the bracket and in the tooltip. |
| `height` | `number` | `220` | Plot height in pixels. |
| `formatValue` | `(value: number) => string` |  | Left axis, tooltip and table. Defaults to compact numbers in the reader's locale. |
| `formatCategory` | `(category: string) => string` |  | Formats category labels. |
| `onBarClick` | `(row: ParetoRow, index: number) => void` |  | Bars become buttons, for opening the log behind a cause. |
| `loading` | `boolean` | `false` | A skeleton with no data, or the last data dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Grow the bars and draw the line on first view. |
| `locale` | `string` |  | BCP 47 tag for the default formatters. |

### computePareto

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(items, options?)` | `({ category, value }[], ParetoOptions) => ParetoRow[]` |  | Sorts, folds the tail and returns each row's share, cumulative share and whether it is one of the vital few. |

## Behavior

- The left axis runs from zero to the total, so it and the percentage axis are one honest scale and the line meets the first bar at its top.
- The vital few are the smallest leading set whose cumulative share reaches the threshold: a darker ink, a bracket with the count and share, and a dashed divider.
- Folding needs at least two categories to fold; a lone small category keeps its name. Zero and negative values are dropped.
- Names tilt instead of thinning out when the bands get narrow, because on a Pareto every name matters.

## Motion

- First view grows the bars from the baseline in 360ms on the expo ease-out, then draws the cumulative line in 300ms.
- Folding or new data morphs the bars and gridlines together in 300ms; the tooltip glides between bars on the follow spring.
- Reduced motion renders every change at once and keeps the 140ms tooltip fade.

## Accessibility

- A labeled group with one tab stop; each bar is an image (or a button with onBarClick) named with its value, share, cumulative share and group.
- Arrow keys move between bars, Home and End jump, Enter and Space activate, and the focused bar gets a drawn ring and its tooltip.
- The split never relies on ink alone: the bracket, its label and the divider say it, and a visually hidden table repeats the ranking.
