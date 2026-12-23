# Control Chart

Process measurements against computed control limits, with run-rule signals explained point by point.

```bash
npx shadcn@latest add weareparagon/baseford-ui/control-chart
```

Source: [components/ui/control-chart.tsx](../components/ui/control-chart.tsx)

## Usage

```tsx
import { ControlChart } from "@/components/ui/control-chart";

<ControlChart
  label="Bore diameter, OP30 on VMC-04"
  data={samples} // numbers, or { value, at, label, note }
  baseline={20}
  spec={{ upper: 25.021, lower: 25 }}
  zones
  formatValue={(v) => v.toFixed(3)}
/>

// The statistics on their own

const limits = computeControlLimits(values);
const signals = findViolations(values, limits);
```

## Props

### ControlChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `(number \| { value: number; label?: string; at?: Date \| number \| string; note?: string })[]` |  | Measurements in the order they were taken. |
| `label` (required) | `string` |  | Names the chart for screen readers and captions the data table. |
| `limits` | `Partial<ControlLimits>` |  | Pin center, ucl, lcl or sigma. Whatever is left out is computed from the data. |
| `baseline` | `number` |  | Compute limits from only the first N points, so a later shift is judged against the settled process. |
| `spec` | `{ upper?: number; lower?: number }` |  | Engineering tolerance, drawn dash-dot. Never used for the run rules. |
| `zones` | `boolean` | `false` | Shade and letter the 1σ and 2σ zones. |
| `rules` | `ControlRule[]` | `all four` | Which run rules to test. |
| `height` | `number` | `220` | Plot height in pixels. Width follows the container. |
| `formatValue` | `(value: number) => string` |  | Ticks, limit labels, tooltip and table. Defaults to three decimals in the reader's locale. |
| `formatX` | `(datum, index) => string` |  | Overrides the sample label. |
| `timeZone` | `string` | `"UTC"` | IANA zone for `at` timestamps. |
| `locale` | `string` |  | BCP 47 tag for numbers and dates. |
| `legend` | `boolean` | `true` | The key above the plot, with the count of signals. |
| `loading` | `boolean` | `false` | A skeleton with no data, or the last data dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No measurements yet"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Draw the line in the first time it scrolls into view. |

### computeControlLimits

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(values)` | `(number[]) => ControlLimits` |  | Mean ± 3 sigma for an individuals chart, sigma estimated from the average moving range (MR̄ / 1.128). |

### findViolations

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(values, limits, rules?)` | `(number[], ControlLimits, ControlRule[]) => { index: number; rules: ControlRule[] }[]` |  | Points that break a run rule: beyond 3σ, 2 of 3 beyond 2σ, 8 in a row on one side, 6 trending. Labels live in controlRuleLabels. |

## Behavior

- Limits come from the moving range, not the plain standard deviation, so a shifted run does not widen its own limits; baseline freezes them on the first N points.
- Each rule flags the point that completes its pattern and every later point that keeps it going, which is where an operator would act.
- Limit labels in the right margin step apart when two lines land within a row of each other, and drop their values under 420px.
- Samples from a single day show only the clock on the axis; the tooltip and the table always carry the date.

## Motion

- First view draws the line along its length in 400ms on the quart ease-out, with the points fading in behind it.
- The crosshair, ring and tooltip follow the pointer on the follow spring through motion values and jump for the keyboard.
- Reduced motion renders the finished chart at once and keeps the 140ms tooltip fade.

## Accessibility

- The plot is one tab stop with slider semantics: arrow keys read each point, Home and End jump, Page keys move ten, and Shift with an arrow jumps between out-of-control points.
- Each announcement gives the sample, the value and either in control or the rules it broke; a ring and crosshair mark the point being read.
- Signals are a diamond in the danger tone, never color alone, and the whole series is repeated in a visually hidden table.
