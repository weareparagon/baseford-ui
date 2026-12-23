# Bullet Chart

A measure against its target and ranges on one row, aligned down a list.

```bash
npx shadcn@latest add weareparagon/baseford-ui/bullet-chart
```

Source: [components/ui/bullet-chart.tsx](../components/ui/bullet-chart.tsx)

## Usage

```tsx
import { BulletChart, BulletList } from "@/components/ui/bullet-chart";

const ranges = [
  { to: 65, label: "Below floor" },
  { to: 80, label: "Marginal" },
  { to: 100, label: "On track" },
];

<BulletList label="Mission-capable rate by fleet" max={100} axis formatValue={(v) => `${v}%`}>
  <BulletChart label="Tanker wing" value={81.4} target={80} comparative={77.9} ranges={ranges} suffix="%" />
  <BulletChart label="Airlift wing" value={72.6} target={82} comparative={75.1} ranges={ranges} suffix="%" />
</BulletList>

<BulletChart label="Awaiting parts" value={31} target={18} better="lower" max={40} />
```

## Props

### BulletChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is being measured. Shown at the start of the row and used as the meter's name. |
| `value` (required) | `number \| null` |  | The measure, drawn as the bar. null shows a dash: no data, not zero. |
| `target` | `number` |  | The goal, drawn as a tick across the bar. Adds the gap-to-goal column. |
| `comparative` | `number` |  | A second reference, usually the prior period, drawn as a notch on the top edge. |
| `ranges` | `{ to: number; label?: string }[]` |  | Qualitative ranges behind the bar, ascending, poorest first. Darkest to lightest. |
| `min` | `number` | `0` | Start of the scale. Inside a BulletList the list's scale wins. |
| `max` | `number` |  | End of the scale. Defaults to the largest number given. |
| `better` | `"higher" \| "lower"` | `"higher"` | Which side of the target is good. lower is for cost, defects and downtime. |
| `targetLabel` | `string` | `"Goal"` | The word for the target in the tooltip and announcement. |
| `comparativeLabel` | `string` | `"Prior"` | The word for the comparative marker. |
| `suffix` | `string` |  | Text after every number: "%", " hrs". |
| `format` | `Intl.NumberFormatOptions` |  | Formatting for every number. |
| `size` | `"sm" \| "md"` | `"md"` | 26px rows with a 12px track, or 32px rows with an 18px track. |
| `loading` | `boolean` | `false` | A pulsing track and a placeholder for the value. |
| `locale` | `string` |  | BCP 47 tag for number formatting. |

### BulletList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Names the group for screen readers. |
| `max` (required) | `number` |  | End of the shared scale every bullet inside draws on. |
| `min` | `number` | `0` | Start of the shared scale. |
| `size` | `"sm" \| "md"` |  | Row density for every bullet inside. |
| `axis` | `boolean` | `false` | Print the scale's start, midpoint and end under the bars. |
| `formatValue` | `(value: number) => string` |  | Formats the axis labels. |

## Behavior

- Inside a BulletList every row shares one scale and one set of columns (subgrid), so names, bars, values and gaps line up and bar lengths compare down the list. A lone BulletChart scales to its own numbers.
- The bar always starts at the scale's minimum. Ranges step from darkest (poorest) to lightest in foreground opacity; target and comparative are different shapes, a tick and a notch, not different colors.
- The gap to goal carries an arrow for direction and turns danger only when the goal is missed, judged by better. With no target the column stays empty so rows still align.
- In a container under 400px the bar drops to its own full-width line beneath the name and figures. Values off the scale are pinned to its ends.

## Motion

- The measure grows from the start of the scale on first paint and glides to each new value, 300ms on the in-out quart curve, as a transform; the target tick and notch slide with it.
- The detail popup fades in over 150ms above the end of the bar. No JavaScript animation runs, so a table of hundreds stays cheap.
- Reduced motion places the bar and markers at once.

## Accessibility

- Each row is a meter named by its label; aria-valuetext reads the value, goal, gap, comparative and range in one sentence.
- A list is one tab stop: Up and Down move between rows, Home and End jump. A lone bullet is focusable on its own. Focus shows the outline and the same detail popup as hover.
- Nothing depends on color: missed goals also show a direction arrow and are spoken as above or below goal.
