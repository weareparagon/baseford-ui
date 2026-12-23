# Contribution Graph

A year of daily activity as a keyboard-walkable heatmap with a gliding tooltip.

```bash
npx shadcn@latest add weareparagon/baseford-ui/contribution-graph
```

Source: [components/ui/contribution-graph.tsx](../components/ui/contribution-graph.tsx)

## Usage

```tsx
import { ContributionGraph } from "@/components/ui/contribution-graph";

<ContributionGraph
  data={[{ date: "2026-09-15", count: 4 }, { date: "2026-09-16", count: 1 }]}
  endDate="2026-09-22"
  unit={["alarm", "alarms"]}
  label="Alarms raised on VMC-04"
  onSelectedChange={(date) => setDay(date)}
/>
```

## Props

### ContributionGraph

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `{ date: string; count: number }[]` |  | Days with activity as ISO dates. Missing days count as zero; repeated dates add up. |
| `endDate` | `string` |  | The last day shown. Defaults to the latest date in data. |
| `weeks` | `number` | `53` | How many weeks, ending with endDate's week. |
| `weekStartsOn` | `0 \| 1` | `0` | Sunday or Monday at the top. |
| `thresholds` | `[number, number, number, number]` |  | Lower bounds for levels 1–4. Defaults to quarters of the busiest day. |
| `unit` | `[string, string]` | `["contribution", "contributions"]` | Singular and plural nouns for the tooltip, labels and summary. |
| `label` | `string` | `"Activity"` | Names the grid for screen readers. |
| `selected` | `string \| null` |  | The selected day (controlled). |
| `defaultSelected` | `string \| null` | `null` | The initially selected day (uncontrolled). |
| `onSelectedChange` | `(date: string \| null) => void` |  | Called on click, Enter or Space. Selecting the selected day clears it. |
| `cellSize` | `number` | `12` | Largest cell. Cells shrink to fit down to 9px, then the graph scrolls. |
| `legend` | `boolean` | `true` | The total and the Less–More key underneath. |
| `loading` | `boolean` | `false` | Pulsing empty cells in the final layout. |
| `animated` | `boolean` | `true` | Fade the weeks in, oldest first, on first view. |
| `locale` | `string` |  | BCP 47 tag for month, weekday and number formats. |

## Behavior

- Dates are read and drawn in UTC, so a day never slides into its neighbor for someone west of Greenwich.
- Cells shrink to fit the year into the width; on a phone they stop at 9px and the graph scrolls, opened on the latest week with the cut edge faded.
- Month labels sit over the week holding the 1st and drop out rather than collide; weekday labels stay outside the scroller so they never scroll away.
- Level 0 is a visible empty cell, and the default levels scale to the busiest day so a quiet year still shows its shape.

## Motion

- First view fades and scales the cells in as a wave from oldest to newest, 300ms each on the expo ease-out, the whole year in about half a second.
- One tooltip glides between cells on the follow spring as the pointer sweeps, and jumps for the keyboard. Hover and focus outlines change instantly.
- Reduced motion drops the wave and the glide; everything is simply there.

## Accessibility

- A grid with a row per weekday and one tab stop; each cell is named with its count and full date, and aria-selected marks the chosen day.
- Arrows move a day or a week, Page Up and Page Down four weeks, Home and End along the row (with Ctrl or Cmd to the first and last day), Enter or Space selects, Escape closes the tooltip.
- The grid's name carries the total for the range, so the summary is heard before the cells.
