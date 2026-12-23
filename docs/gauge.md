# Gauge

One reading on a banded arc, with a needle or fill and its status in words.

```bash
npx shadcn@latest add weareparagon/baseford-ui/gauge
```

Source: [components/ui/gauge.tsx](../components/ui/gauge.tsx)

## Usage

```tsx
import { Gauge } from "@/components/ui/gauge";

<Gauge
  label="System A pressure"
  value={3010}
  min={2000}
  max={3600}
  unit="psi"
  variant="needle"
  bands={[
    { to: 2400, tone: "danger", label: "Low pressure" },
    { to: 2800, tone: "caution" },
    { to: 3200, tone: "normal" },
    { to: 3400, tone: "caution" },
    { tone: "danger", label: "Overpressure" },
  ]}
/>

<Gauge size="sm" sweep={180} label="Fluid temp" value={71} max={130} unit="°C" />
```

## Props

### Gauge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | The reading. null shows a dash and "No reading": an offline sensor, not a zero. |
| `label` (required) | `string` |  | What is being measured. Shown under the arc and used as the meter's name. |
| `min` | `number` | `0` | The start of the scale. |
| `max` | `number` | `100` | The end of the scale. |
| `unit` | `string` |  | Short unit after the number and in the status line: "psi", "°C", "%". |
| `bands` | `{ to?: number; tone: "normal" \| "caution" \| "danger"; label?: string }[]` |  | Threshold bands in ascending order. Each starts where the last ended; the final one runs to max. |
| `sweep` | `240 \| 180` | `240` | The arc's sweep in degrees. 180 is flatter, for rows of small gauges. |
| `variant` | `"fill" \| "needle"` | `"fill"` | fill draws the reading as an arc from min; needle points at it, for readings that should sit inside a range. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 92, 148 or 196px across the arc. sm drops the tick values. |
| `format` | `Intl.NumberFormatOptions` |  | Formatting for the number, ticks and status. |
| `status` | `boolean` | `true` | The line under the gauge that names the band and the limit crossed. |
| `loading` | `boolean` | `false` | A pulsing track and a placeholder where the number goes. |
| `animated` | `boolean` | `true` | Sweep from min on mount and spring to each new reading. |
| `locale` | `string` |  | BCP 47 tag for number formatting. |

### getGaugeStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(value, bands, min, max)` | `(number, GaugeBand[] \| undefined, number, number) => GaugeStatus` |  | The band a reading falls in, with which side of normal it is on and the limit it crossed, for alarms and table cells that must agree with the gauge. |

## Behavior

- The band is never color alone: the status line says it in words with the limit crossed ("Caution: above 3,200 psi"), an icon changes with it, threshold ticks are labeled, and the ring gets heavier from normal to danger.
- A reading outside the scale pins the needle or fill at the end while the number and the accessible value keep the true figure. null is a distinct no-reading state.
- With a needle the number sits under the hub; with a fill it sits in the bowl of the arc. sm keeps the ticks but drops their values, and the status line truncates rather than wrapping.
- Many on one screen stay cheap: geometry is memoized per size and bands, there are no observers, and a new reading updates one motion value without rendering per frame.

## Motion

- The needle or fill moves on the soft spring (stiffness 520, damping 52, mass 0.7), which is over-damped: it settles on the reading in about 200ms and never swings past it.
- On mount it sweeps up from min once. The number changes in one frame in tabular digits, and the status color steps over 200ms.
- Reduced motion jumps straight to the reading.

## Accessibility

- The root is a meter named by its label, with aria-valuenow, min and max, and aria-valuetext that reads the value, unit and status together.
- The bands and their limits are attached as a description, so a screen reader can hear the ranges as well as the reading.
- It is a readout, not a control: nothing is focusable and nothing is hidden behind hover.
