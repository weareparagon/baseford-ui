# Line Chart

Multi-series lines with a snapping crosshair, full readout and a toggling legend.

```bash
npx shadcn@latest add weareparagon/baseford-ui/line-chart
```

Source: [components/ui/line-chart.tsx](../components/ui/line-chart.tsx)

## Usage

```tsx
import { LineChart } from "@/components/ui/line-chart";

<LineChart
  label="Data downlinked per day by ground station, last 30 days"
  data={days}
  xKey="date"
  series={[
    { key: "svb", label: "Svalbard" },
    { key: "fbk", label: "Fairbanks" },
    { key: "previous", label: "Svalbard, previous 30 days", variant: "dashed" },
  ]}
  curve="monotone"
  area
/>
```

## Props

### LineChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per x position. A missing or null value breaks that line. |
| `xKey` (required) | `keyof T` |  | The field on the x axis. |
| `series` (required) | `{ key; label; className?; variant?: "solid" \| "dashed" }[]` |  | Lines to draw. Dashed reads as a comparison: last period, forecast, budget. |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `height` | `number` | `220` | Plot height in pixels. Width follows the container. |
| `curve` | `"linear" \| "monotone"` | `"linear"` | Monotone smooths without overshooting peaks or inventing dips. |
| `area` | `boolean` | `false` | A wash under the first visible series. |
| `zero` | `boolean` | `false` | Keep zero on the y axis. |
| `formatValue` | `(value: number) => string` |  | Ticks and tooltip. Defaults to compact numbers in the reader's locale. |
| `formatX` | `(x: string) => string` |  | Formats x labels and the tooltip title. |
| `hidden` | `string[]` |  | Series keys hidden by the legend (controlled). |
| `defaultHidden` | `string[]` | `[]` | Initially hidden series (uncontrolled). |
| `onHiddenChange` | `(hidden: string[]) => void` |  | Called when the legend toggles a series. |
| `loading` | `boolean` | `false` | No data: a pulsing placeholder line. With data: the last result dimmed. |
| `emptyLabel` | `string` | `"No data for this period"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Draw the lines in the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

## Behavior

- The crosshair snaps to the nearest x, and the tooltip lists every visible series there, so the pointer never has to land on a 2px line.
- Hiding a series rescales the y axis to what is left; hovering a legend key dims the other lines; hiding all of them offers Show all instead of an empty frame.
- X labels thin to as many as fit and always keep the last date; the tooltip flips sides at the middle so it never covers the crosshair.
- On touch, dragging across scrubs and lifting lets go, while vertical swipes still scroll the page.

## Motion

- Solid lines draw along their length on first view, 1s on the out-quart curve, 80ms apart; a dashed comparison fades in after them.
- Toggling a series fades it in 200ms while every other line, gridline and tick morphs to the new scale, 450ms in-out.
- The crosshair and its dots follow the pointer on the follow spring and jump for the keyboard. Reduced motion draws everything at once and keeps short fades.

## Accessibility

- The plot is a slider over the x positions: aria-valuetext reads the date and every visible series' value.
- Arrow keys step one point, Page Up and Page Down a week, Home and End jump, Escape clears; keyboard focus starts on the latest point.
- Legend keys are toggle buttons with aria-pressed, and hidden series are struck through as well as faded.
