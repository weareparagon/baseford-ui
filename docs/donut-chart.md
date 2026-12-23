# Donut Chart

A gapped ring that sweeps in, lifts a segment and rolls its value.

```bash
npx shadcn@latest add weareparagon/baseford-ui/donut-chart
```

Source: [components/ui/donut-chart.tsx](../components/ui/donut-chart.tsx)

## Usage

```tsx
import { DonutChart } from "@/components/ui/donut-chart";

<DonutChart
  label="Hall 2 facility power by system"
  data={[
    { label: "IT load", value: 1184 },
    { label: "CRAH units", value: 262 },
    { label: "Chillers", value: 118 },
  ]}
  format={{ maximumFractionDigits: 0 }}
  suffix=" kW"
  totalLabel="Total"
/>
```

## Props

### DonutChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `{ label: string; value: number; className?: string }[]` |  | Segments. Sorted largest first; zero and negative values are dropped. |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `size` | `number` | `176` | Diameter in pixels. |
| `thickness` | `number` | `22` | Ring thickness in pixels. |
| `format` | `Intl.NumberFormatOptions` |  | Applied to the center, the legend and the announcements. |
| `suffix` | `string` |  | Text after every number: " GB", " seats". |
| `totalLabel` | `string` | `"Total"` | What the center says when nothing is highlighted. |
| `total` | `number` |  | Override the center figure. Defaults to the sum. |
| `maxSegments` | `number` | `6` | Anything past this folds into one Other slice. |
| `legend` | `"right" \| "bottom" \| "none"` | `"right"` | Right wraps below the ring when there isn't room. |
| `loading` | `boolean` | `false` | A pulsing track and legend skeleton. |
| `emptyLabel` | `string` | `"No data"` | Shown in the center of an empty track. |
| `animated` | `boolean` | `true` | Sweep the ring in the first time it scrolls into view. |
| `locale` | `string` |  | BCP 47 tag. Defaults to the reader's locale. |

## Behavior

- Every slice gets a minimum sweep and a 2px gap, and the long tail folds into Other, so nothing is a sliver nobody can point at.
- Hovering a segment or its legend row highlights both, dims the rest and puts that value in the center; on touch a tap pins it until the next tap.
- Percentages keep one decimal everywhere so the legend column never jitters between 4% and 47.2%.

## Motion

- First view sweeps the ring clockwise from twelve o'clock through a mask, 900ms on the out-quart curve.
- The active segment grows outward 4px from the center and the others fade to 35%, 200ms on the expo ease-out; the center figure rolls digit by digit and its label slides 6px.
- Reduced motion shows the ring with a 200ms fade, drops the lift and the roll, and keeps the dimming.

## Accessibility

- The ring is a labeled group with one tab stop; each segment is an image named with its label, value and share.
- Arrow keys cycle segments, Home and End jump, and the focused segment lifts and fills the center.
- A polite status region announces the highlighted segment, and the legend repeats every value as text.
