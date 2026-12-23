# Radar Chart

Up to three profiles across shared axes, told apart by ink, dash and marker.

```bash
npx shadcn@latest add weareparagon/baseford-ui/radar-chart
```

Source: [components/ui/radar-chart.tsx](../components/ui/radar-chart.tsx)

## Usage

```tsx
import { RadarChart } from "@/components/ui/radar-chart";

<RadarChart
  label="Supplier scorecards, Q3, scored 0 to 100"
  data={[
    { criterion: "Quality", halden: 94, corvex: 81 },
    { criterion: "On-time delivery", halden: 78, corvex: 92 },
    { criterion: "Cost", halden: 62, corvex: 74 },
    { criterion: "Responsiveness", halden: 85, corvex: 70 },
    { criterion: "Compliance", halden: 97, corvex: 88 },
  ]}
  axisKey="criterion"
  series={[
    { key: "halden", label: "Halden Precision" },
    { key: "corvex", label: "Corvex Machining" },
  ]}
  max={100}
/>
```

## Props

### RadarChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per axis, in order around the chart. Needs at least three; four to eight read well. |
| `axisKey` (required) | `keyof T` |  | The field that names each axis. |
| `series` (required) | `{ key: string; label: string; className?: string }[]` |  | The profiles to compare. Only the first three are drawn. |
| `label` (required) | `string` |  | Names the chart for screen readers and captions the data table. |
| `max` | `number` |  | The value of the outer ring, shared by every axis. Defaults to a round number above the data. The center is always zero. |
| `size` | `number` | `260` | The largest plot diameter in pixels; it shrinks to fit a narrow container. |
| `levels` | `number` | `4` | How many grid rings. |
| `formatValue` | `(value: number) => string` |  | Ring labels, tooltip and table. |
| `formatAxis` | `(axis: string) => string` |  | Formats axis names. |
| `legend` | `boolean` |  | The key above the plot. On by default with two or more profiles. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton ring; with data, the last result dimmed. |
| `emptyLabel` | `string` | `"No scores yet"` | Shown when there are fewer than three axes. |
| `animated` | `boolean` | `true` | Open the profiles out from the center the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

## Behavior

- When not to use it: more than three profiles, axes in different units or scales, axes with no natural order (the shape then means nothing), or when readers need exact comparisons. A grouped bar chart or a table answers those better; this is for seeing the overall shape of a few like-for-like profiles.
- Every axis shares one scale from zero at the center to max at the rim; values above max are clamped to the rim and still read in full in the tooltip and table.
- Axis labels grow away from the plot and wrap to two lines inside the room that is left, so they never clip; the plot shrinks before a label does.
- Each profile has its own ink step, dash pattern and marker shape, repeated in the legend and tooltip. Hovering a legend entry dims the other profiles.

## Motion

- First view opens each polygon from the center to its values, 340ms on the expo ease-out, 30ms apart; markers fade in as it lands.
- New data morphs polygons and slides markers over 300ms in-out. The tooltip glides between axes on the follow spring and jumps for the keyboard.
- Reduced motion renders every change at once and keeps the 140ms tooltip fade.

## Accessibility

- The plot is one tab stop exposed as a slider over the axes: arrow keys step around the chart and wrap, Home and End jump, Escape clears, and each step announces the axis with every profile's value.
- The active axis gets a stronger spoke, larger markers, a brighter label and the tooltip, alongside the focus outline.
- A visually hidden table has one row per axis and one column per profile.
