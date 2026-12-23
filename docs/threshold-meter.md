# Threshold Meter

A reading against its low and high limits, with setpoint, seen range and status.

```bash
npx shadcn@latest add weareparagon/baseford-ui/threshold-meter
```

Source: [components/ui/threshold-meter.tsx](../components/ui/threshold-meter.tsx)

## Usage

```tsx
import { ThresholdMeter } from "@/components/ui/threshold-meter";

<ThresholdMeter
  label="System 2 pressure"
  value={3012}
  min={1800}
  max={3800}
  unit="psi"
  limits={{ lowLow: 2200, low: 2600, high: 3250, highHigh: 3500 }}
  setpoint={3000}
/>
```

## Props

### ThresholdMeter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is measured. Always the accessible name; drawn as the heading in md. |
| `value` (required) | `number \| null` |  | The reading. null while there is no data. |
| `min` (required) | `number` |  | The low end of the scale. |
| `max` (required) | `number` |  | The high end of the scale. |
| `limits` (required) | `{ lowLow?, low?, high?, highHigh? }` |  | Operating limits. Any may be left out, for a one-sided or two-step scale. |
| `unit` | `string` |  | Shown after the reading and read with it. |
| `decimals` | `number` | `0` | Fixed fraction digits for the reading and tick labels. |
| `setpoint` | `number` |  | Where the controller is trying to hold the value. Drawn as an open triangle under the track. |
| `seen` | `{ min: number; max: number }` |  | Lowest and highest reading over the period, drawn as a whisker above the track. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Vertical reads bottom to top, for levels and temperatures. |
| `size` | `"sm" \| "md"` | `"md"` | md has a heading and tick labels. sm is one row for tables: track, reading, status mark. Horizontal only. |
| `ticks` | `boolean` | `true` | Label each limit and the ends of the scale (md). |
| `length` | `number` | `168` | Track length in px when vertical. |
| `labels` | `Partial<Record<ThresholdBand, string>>` |  | Override the status words, e.g. { "high-high": "Trip" }. |
| `locale` | `string` | `"en-US"` | Number formatting for the reading and ticks. |

### getBand

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number` |  | Returns "low-low" \| "low" \| "normal" \| "high" \| "high-high". A value exactly on a limit has crossed it. |
| `limits` (required) | `ThresholdLimits` |  | The same limits the meter takes. |

## Behavior

- A reading beyond the scale pins the marker at the end while the number keeps telling the truth. With no data the marker goes, the reading shows dashes and the status says No data.
- The status word sits in a cell as wide as the longest word, and the reading is as wide as the widest value on the scale, so a column of meters keeps its tracks aligned as bands change.
- Tick labels near an end anchor to it instead of centering, and the scale's own end labels give way when a limit label would sit on top of them.
- The marker is cut out from the track with a ring in the surface color; set --meter-cutout when the meter isn't on a raised surface.

## Motion

- The marker travels on the snappy spring (700/60, mass 0.6) using transform alone, so a row of meters updating together stays cheap, and it retargets mid-flight.
- Crossing into another band washes the status once in its soft tone, held for half of 1400ms then eased out; the reading rolls with NumberFlow. The seen whisker widens over 150ms.
- Reduced motion places the marker and whisker at once and keeps the wash, which is a color fade.

## Accessibility

- A meter named by its label. Its value text reads the reading with its unit, the band in words, the setpoint, and every limit.
- Band is never color alone: caution zones are hatched and outer limits solid on the track, and the status pairs a circle, triangle or square with its word. In sm the word stays for screen readers.
- Not focusable; it reports and has nothing to operate.
