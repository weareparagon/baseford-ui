# Area Chart

Stacked, overlaid or 100% areas with a scrubbing crosshair and a toggling legend.

```bash
npx shadcn@latest add weareparagon/baseford-ui/area-chart
```

Source: [components/ui/area-chart.tsx](../components/ui/area-chart.tsx)

## Usage

```tsx
import { AreaChart } from "@/components/ui/area-chart";

<AreaChart
  label="Flight hours per week by airframe"
  data={hours}
  xKey="week"
  series={[
    { key: "airlift", label: "Airlift" },
    { key: "tanker", label: "Tanker" },
    { key: "rotary", label: "Rotary wing" },
  ]}
  formatValue={(v) => `${v} h`}
/>

<AreaChart label="Share of flight hours" data={hours} xKey="week" series={series} normalized />
```

## Props

### AreaChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per point on the x axis, in order. A null or missing value leaves a gap. |
| `xKey` (required) | `keyof T` |  | The field on the x axis: a date label, a week, a timestamp string. |
| `series` (required) | `{ key: string; label: string; className?: string }[]` |  | Which fields to draw, bottom of the stack first. className sets an ink, e.g. "text-danger". |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `stacked` | `boolean` | `true` | Stack the series so the top edge is the total. Off overlays them from a shared baseline. |
| `normalized` | `boolean` | `false` | Stack to 100% and read each series as its share. Implies stacked. |
| `curve` | `"linear" \| "monotone"` | `"linear"` | Straight segments, or a smooth curve that never overshoots a peak. |
| `height` | `number` | `220` | Plot height in pixels. |
| `formatValue` | `(value: number) => string` |  | Ticks, tooltip and readout. Defaults to compact numbers in the reader's locale. |
| `formatX` | `(x: string) => string` |  | Formats x labels. |
| `hidden` | `string[]` |  | Series keys hidden by the legend (controlled). |
| `defaultHidden` | `string[]` | `[]` | Series hidden at first (uncontrolled). |
| `onHiddenChange` | `(hidden: string[]) => void` |  | Called when the legend shows or hides a series. |
| `legend` | `boolean` |  | A toggling key above the plot. On by default with two or more series. |
| `loading` | `boolean` | `false` | With no data, a pulsing placeholder; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Wipe the areas in from the left the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatters. |

## Behavior

- A missing value breaks its band into runs instead of dropping to zero; a lone point between two gaps still draws as a dot, and the tooltip prints a dash for it.
- Hiding a series collapses it onto its floor and the scale refits to what is left. Hide them all and the plot offers a Show all button in place of an empty frame.
- Stacks count negative values as zero, since a stack only reads for quantities that add up. Overlaid mode keeps them and extends the axis below zero.
- X labels thin to as many as fit and always keep the last. Every path is built once per change of data or size, so scrubbing 500 points rebuilds nothing.

## Motion

- First view wipes the areas in from the left behind a clip, 400ms on the expo ease-out; the clip comes off afterwards so resizes are never cut.
- Switching mode or toggling a series morphs every band, gridline and tick on one soft spring, so the grid never disagrees with the areas mid-flight.
- The crosshair and its dots follow the pointer on the follow spring and jump for the keyboard; hovering a legend key dims the other series over 150ms.
- Reduced motion drops the wipe and the morphs: every change lands at once, and the tooltip keeps its short fade.

## Accessibility

- The plot is one tab stop with the slider role: its value text reads the focused point, every visible series and the total.
- Left and Right move a point, Page Up and Page Down move seven, Home and End jump, Escape dismisses the readout.
- Legend keys are toggle buttons with aria-pressed, and each series has its own dash pattern so none is told apart by shade alone.
- The same numbers ship as a visually hidden table, captioned with the chart label.
