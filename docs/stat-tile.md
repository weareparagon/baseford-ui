# Stat Tile

KPI card whose sparkline you scrub to read the headline for any day.

```bash
npx shadcn@latest add weareparagon/baseford-ui/stat-tile
```

Source: [components/ui/stat-tile.tsx](../components/ui/stat-tile.tsx)

## Usage

```tsx
import { StatTile } from "@/components/ui/stat-tile";

<StatTile
  label="Good parts"
  value={40210}
  compact
  delta={6.4}
  comparison="vs previous 30 days"
  data={daily} // [{ label: "Sep 21", value: 1412 }, …]
  periods={[{ value: "7d", label: "7D" }, { value: "30d", label: "30D" }]}
  period={period}
  onPeriodChange={setPeriod}
  loading={isFetching}
/>
```

## Props

### StatTile

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The metric's name. Labels the tile as a group. |
| `value` (required) | `number \| null` |  | The headline. null while loading shows a skeleton of the same size. |
| `currency \| compact \| decimals \| format` | `NumberFormatShortcuts` |  | Formatting for the headline, currency, compact scale, fixed decimals or any Intl option. With compact, hovering or focusing the value shows it exactly. |
| `delta` | `number \| null` |  | Change against the comparison period, in percentage points. |
| `inverse` | `boolean` | `false` | For churn, latency or cost: down is good for the badge, the tint and the line color. |
| `comparison` | `string` |  | What the delta is measured against: vs previous 30 days. |
| `data` | `{ label: string; value: number }[]` |  | The series behind the sparkline, oldest first. Labels show while scrubbing. |
| `periods` | `{ value: string; label: string }[]` |  | Period choices, shown as a small radio group. |
| `period / defaultPeriod` | `string` |  | Selected period, controlled or uncontrolled. |
| `onPeriodChange` | `(period: string) => void` |  | Called with the new period; fetch and set loading. |
| `loading` | `boolean` | `false` | Skeleton with no value; with a value, keeps it on screen, dims the line and spins a small indicator. |
| `error` | `string` |  | Couldn't load or refresh. Replaces the caption, or the value when there is none. |
| `onRetry` | `() => void` |  | Adds a Try again button beside the error. |
| `locale` | `string` |  | BCP 47 tag. Defaults to the reader's locale. |

## Behavior

- Scrubbing the sparkline (pointer, touch drag or arrow keys) sets the headline to that day, the caption to its date and the badge to the change since the start of the window; letting go puts everything back.
- A refetch never blanks the tile: the old numbers stay, the line dims to 50% and a small spinner sits by the label until the new data lands.
- The headline tints when the value changes in place (a live update), but not when a new period answers a different question, and not while scrubbing.
- Every series is resampled to 64 points, so 7, 30 and 90 days morph into each other; the skeleton, the error and the ready state share one height, so the grid never jumps.

## Motion

- The line and area morph between periods over 500ms on the in-out quart; the period pill slides on the snappy spring (520/38).
- The headline changes in one frame, in tabular digits so its width holds, and tints success or danger for the first 35% of 1.4s.
- The scrub hairline and dot follow the pointer with no easing, because anything slower reads as lag.
- Reduced motion swaps the line and pill instantly; the tint and the scrubbed values still update.

## Accessibility

- The tile is a group named by its label; the period picker is a radio group with arrow-key selection.
- The sparkline is one tab stop described as a trend; Left and Right step through the days, Home and End jump, Escape leaves, and each point is read from a polite live region.
- With compact values the headline is focusable and its exact value is its accessible name, with the same value in a tooltip for sighted keyboard and mouse users.
