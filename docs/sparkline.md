# Sparkline

A tiny trend line that draws in once and scrubs to any point.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sparkline
```

Source: [components/ui/sparkline.tsx](../components/ui/sparkline.tsx)

## Usage

```tsx
import { Sparkline } from "@/components/ui/sparkline";

<Sparkline data={supplyAir} labels={hours} label="CRAH-02 supply air, last 24 hours" tone="trend" inverse />

// Let the scrub drive a headline instead of a tooltip.
const [at, setAt] = useState<number | null>(null);
<Sparkline data={itLoad} variant="area" height={56} tooltip={false} onScrub={setAt} />
```

## Props

### Sparkline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `(number \| null)[]` |  | The series, oldest first. null leaves a gap in the line. |
| `labels` | `string[]` |  | One label per point, shown in the pill and announced while scrubbing. |
| `label` | `string` | `"Trend"` | Names the series for screen readers. |
| `variant` | `"line" \| "area"` | `"line"` | A bare line, or a line over a wash that fades to the floor. |
| `tone` | `"neutral" \| "trend" \| "success" \| "danger"` | `"neutral"` | trend goes success or danger by comparing the last value with the first. |
| `inverse` | `boolean` | `false` | Under tone="trend", a fall is good news: latency, errors, cost. |
| `height` | `number` | `32` | Pixels. Width always follows the container. |
| `domain` | `[number, number]` |  | Fixed y range, so a column of sparklines compares honestly. |
| `formatValue` | `(value: number) => string` |  | Formats the scrubbed value. Defaults to the reader's locale. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |
| `scrub` | `boolean` | `true` | Pointer and arrow-key scrubbing. Off, it renders as a static image. |
| `tooltip` | `boolean` | `true` | The value pill above the scrubber. Turn it off when onScrub drives a headline. |
| `onScrub` | `(index: number \| null) => void` |  | Called with the scrubbed index, and null when scrubbing ends. |
| `live` | `boolean` | `false` | A soft pulse around the last point, for data still arriving. |
| `animated` | `boolean` | `true` | Reveal left to right the first time it scrolls into view. |

### sparklineGeometry

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `(number \| null)[]` |  | Returns { points, line, area, min, max } in a 100-wide, height-tall box, for drawing your own. |
| `height` (required) | `number` |  | The box height in pixels. |
| `domain` | `[number, number]` |  | Fixed y range. |

## Behavior

- Width is in percent and height in pixels, so it stretches to any column without measuring and the 1.5px stroke never distorts.
- Nulls break the line and the scrubber skips them; a flat series sits mid-height instead of on the floor; empty data draws a faint baseline.
- While scrubbing, the stretch after the pointer steps back to 30% so the part already traveled reads as the answer.
- The pill shifts by its own width in step with the pointer, so it stays inside the box at both ends, and lifts clear of a finger on touch.

## Motion

- First view reveals left to right with a clip, 900ms on the out-quart curve; the last dot pops in on the pop spring as the line reaches it.
- The scrubber follows the pointer on the follow spring (650/45) and jumps for the keyboard, where motion would read as lag.
- Reduced motion swaps the reveal for a 200ms fade and drops the springs and scale; every value still arrives.

## Accessibility

- Interactive, it is a slider: aria-valuetext reads the label and value of the current point, with a summary of first, last, low and high as its description.
- Arrow keys step between points, Home and End jump, Escape lets go; keyboard focus starts on the latest point.
- With scrub off it is role="img" with the summary as its name.
