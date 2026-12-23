# State Timeline

Machine states as patterned bands on a shared time axis, with brush zoom and availability.

```bash
npx shadcn@latest add weareparagon/baseford-ui/state-timeline
```

Source: [components/ui/state-timeline.tsx](../components/ui/state-timeline.tsx)

## Usage

```tsx
import { StateTimeline } from "@/components/ui/state-timeline";

<StateTimeline
  label="Machine states, cell 2, first shift"
  from="2026-11-24T06:00:00Z"
  to="2026-11-24T14:00:00Z"
  rows={[
    { id: "vmc-01", label: "VMC-01", segments: [
      { state: "running", start: "2026-11-24T06:00:00Z", end: "2026-11-24T06:42:00Z" },
      { state: "down", start: "2026-11-24T06:42:00Z", end: "2026-11-24T07:10:00Z", note: "Alarm 2041: spindle overload" },
    ] },
  ]}
/>
```

## Props

### StateTimeline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` (required) | `{ id: string; label: string; segments: { state: string; start; end; note?: string }[] }[]` |  | One row per asset. start and end take a Date, epoch milliseconds or an ISO string. Gaps read as no data. |
| `label` (required) | `string` |  | Names the chart for screen readers and captions the summary table. |
| `states` | `StateDef[]` | `machineStates` | Each state's label, pattern (solid, hatch, cross, dots), ink, tone and how it counts toward availability. |
| `range` | `[number, number] \| null` |  | The visible window in epoch milliseconds (controlled). null shows everything. |
| `defaultRange` | `[number, number] \| null` | `null` | The window when uncontrolled. |
| `onRangeChange` | `(range: [number, number] \| null) => void` |  | Called when a brush, a key or the reset changes the window. |
| `from / to` | `Date \| number \| string` |  | The full extent. Defaults to the earliest start and latest end in the data. |
| `brush` | `boolean` | `true` | Drag across the bands to zoom into that window. |
| `timeZone` | `string` | `"UTC"` | IANA zone for the axis and tooltip, shown at the left of the axis. |
| `rowHeight` | `number` | `22` | Band height in pixels. |
| `summary` | `boolean` | `true` | Availability per row at the right, for the visible window. |
| `legend` | `boolean` | `true` | The key above the bands. |
| `loading` | `boolean` | `false` | Skeleton bands with no rows, or the last data dimmed. |
| `emptyLabel` | `string` | `"No state history for this period"` | Shown when there are no rows. |
| `animated` | `boolean` | `true` | Wipe the bands in on first view. |
| `locale` | `string` |  | BCP 47 tag for times and percentages. |

### summarizeStates

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(segments, states?, range?)` | `(StateSegment[], StateDef[], [number, number]) => { durations: Record<string, number>; availability: number \| null }` |  | Milliseconds in each state inside a window, and up time over up plus down time. Planned stops are left out of the sum. |

## Behavior

- Every state has an ink step and a pattern, so the bands read in grayscale; only faults take the danger tone, with a knocked-out cross hatch.
- One set of pointer handlers serves the whole plot: the segment under the pointer is found by binary search, and each row of rects is memoized so pointing never re-renders them.
- Dragging at least 6px zooms to that window; Reset zoom, a double-click, 0 or Escape returns. Availability is recomputed for whatever window is visible.
- Ticks land on round wall-clock times in the chart's zone and switch from minutes to hours to days as the window changes.

## Motion

- First view wipes the bands in from the left in 350ms on the quart ease-out.
- The tooltip and the brush rectangle are motion values, so they track the pointer without a render per frame; the tooltip springs between rows.
- Reduced motion shows the bands at once and moves the tooltip without the spring. Zooming is always a single frame.

## Accessibility

- The plot is one tab stop: Left and Right move between segments, Up and Down between rows at the same moment, Home and End jump, plus and minus zoom around the segment, 0 resets.
- The segment being read gets a drawn outline and is announced through a polite live region with its asset, state, start, end, duration and note.
- A visually hidden table gives time in each state and availability per asset for the visible window, rather than thousands of segment rows.
