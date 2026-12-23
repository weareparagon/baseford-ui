# Stacked Bar Chart

Stacked or grouped bars with direct labels, totals and a legend that refits the scale.

```bash
npx shadcn@latest add weareparagon/baseford-ui/stacked-bar-chart
```

Source: [components/ui/stacked-bar-chart.tsx](../components/ui/stacked-bar-chart.tsx)

## Usage

```tsx
import { StackedBarChart } from "@/components/ui/stacked-bar-chart";

<StackedBarChart
  label="Downtime minutes by cause, per line"
  data={downtime}
  categoryKey="line"
  series={[
    { key: "changeover", label: "Changeover" },
    { key: "maintenance", label: "Planned maintenance" },
    { key: "unplanned", label: "Unplanned stop", pattern: "hatch" },
  ]}
/>

<StackedBarChart label="Downtime by cause" data={downtime} categoryKey="line" series={series} grouped layout="horizontal" />
```

## Props

### StackedBarChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per bar. |
| `categoryKey` (required) | `keyof T` |  | The field that names each bar: a line, a week, an office. |
| `series` (required) | `{ key: string; label: string; className?: string; pattern?: "solid" \| "hatch" }[]` |  | Which fields to draw, closest to the baseline first. Hatch marks a series apart by texture as well as shade. |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `layout` | `"vertical" \| "horizontal"` | `"vertical"` | Columns up from the x axis, or rows. |
| `grouped` | `boolean` | `false` | Side-by-side bars instead of a stack, for comparing series rather than totals. |
| `height` | `number` | `220` | Plot height for vertical charts. Horizontal charts grow with their rows. |
| `rowHeight` | `number` | `30` | Row height for horizontal charts. |
| `totals` | `boolean` | `true` | Print each stack's total at its end. |
| `segmentLabels` | `boolean` | `true` | Print a segment's value inside it when it fits. |
| `formatValue` | `(value: number) => string` |  | Ticks, labels and tooltip. Defaults to compact numbers in the reader's locale. |
| `formatCategory` | `(category: string) => string` |  | Formats category labels. |
| `hidden` | `string[]` |  | Series keys hidden by the legend (controlled). |
| `defaultHidden` | `string[]` | `[]` | Series hidden at first (uncontrolled). |
| `onHiddenChange` | `(hidden: string[]) => void` |  | Called when the legend shows or hides a series. |
| `legend` | `boolean` |  | A toggling key above the plot. On by default with two or more series. |
| `onSegmentClick` | `(datum: T, seriesKey: string \| null, index: number) => void` |  | Bars become buttons. seriesKey is null when the whole bar, not one segment, is in focus. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Grow the bars from the baseline the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

## Behavior

- A value prints inside its segment only when it fits; on a hatched segment it sits on a small solid chip, because bare digits don't read over stripes.
- The 1px gap between segments is real space, so the surface shows through and there are no borders to tune per theme. The whole band is the hover and tap target.
- Hiding a series from the legend closes the stack and refits the scale and totals. Hide them all and the plot offers a way back instead of an empty frame.
- Stacks treat negative values as zero; grouped bars may dip below the baseline. Category labels thin to every second or third when they would collide.
- A tap pins the tooltip on touch until the next tap outside. Refreshing keeps the last data at half opacity.

## Motion

- First view grows the bars from the baseline in one 350ms move on the expo ease-out; direct labels fade in 250ms later, once there is a bar to sit on.
- After that, switching stacked and grouped, flipping the layout or toggling a series springs every segment, gridline and tick from wherever it is on the soft spring.
- The tooltip glides between bars on the follow spring and jumps for the keyboard; the hovered segment stays full while its neighbours step back over 150ms.
- Reduced motion lands every change at once and keeps the 140ms tooltip fade.

## Accessibility

- The plot is a labeled group with one tab stop; each bar is an image, or a button with onSegmentClick, named with its category, every series value and the total.
- Arrows along the category axis change bars and arrows across it walk the segments of that bar; walking off either end returns to the whole bar. Home and End jump, Enter and Space activate, Escape lets go.
- The segment in focus gets its own drawn ring. Legend keys are toggle buttons, and the same numbers ship as a visually hidden table.
