# Gantt Chart

A read-only schedule with a pinned outline, progress, baselines, dependencies and late flags.

```bash
npx shadcn@latest add weareparagon/baseford-ui/gantt-chart
```

Source: [components/ui/gantt-chart.tsx](../components/ui/gantt-chart.tsx)

## Usage

```tsx
import { GanttChart } from "@/components/ui/gantt-chart";

<GanttChart
  label="Heavy check schedule, aircraft 412"
  scale="week"
  maxHeight={420}
  tasks={[
    { id: "insp", name: "Inspection" },
    { id: "insp-1", parent: "insp", name: "Open access panels", start: "2026-11-06", end: "2026-11-10", progress: 1 },
    { id: "insp-2", parent: "insp", name: "Zonal inspection", start: "2026-11-11", end: "2026-11-19", progress: 0.6,
      dependsOn: ["insp-1"], baseline: { start: "2026-11-11", end: "2026-11-17" } },
    { id: "rts", name: "Release to service", start: "2026-12-18", milestone: true, dependsOn: ["insp-2"] },
  ]}
/>
```

## Props

### GanttChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tasks` (required) | `GanttTask[]` |  | A flat list; parent links make the outline. Fields: id, name, start, end (inclusive), progress, parent, milestone, dependsOn, baseline, code, owner. |
| `label` (required) | `string` |  | Names the chart for screen readers and captions the data table. |
| `scale` | `"day" \| "week" \| "month"` | `"week"` | A column per day, week or month: 28, 14 or 5 pixels a day. |
| `collapsed` | `string[]` |  | Ids of collapsed groups (controlled). |
| `defaultCollapsed` | `string[]` | `[]` | Collapsed groups when uncontrolled. |
| `onCollapsedChange` | `(collapsed: string[]) => void` |  | Called when a group opens or closes. |
| `today` | `Date \| number \| string \| null` |  | Where the today line sits. Defaults to the current date; null hides it. |
| `from / to` | `Date \| number \| string` |  | Fix the visible range instead of fitting it to the tasks. |
| `timeZone` | `string` | `"UTC"` | IANA zone timestamps are read in. Date-only strings are taken as written. |
| `weekend` | `number[]` | `[0, 6]` | Days shaded as non-working, 0 for Sunday. |
| `weekStartsOn` | `number` | `1` | First day of a week column. |
| `taskColumnWidth` | `number` |  | Width of the pinned column. Defaults to 236px, or 132px in a container under 520px. |
| `maxHeight` | `number` |  | Caps the height; the header stays pinned while rows scroll. |
| `onTaskClick` | `(task: GanttTask) => void` |  | Bars and names become pressable. |
| `loading` | `boolean` | `false` | Skeleton rows with no tasks, or the last schedule dimmed. |
| `emptyLabel` | `string` | `"No tasks scheduled"` | Shown when there are no tasks. |
| `animated` | `boolean` | `true` | Draw the bars in on first view. |
| `locale` | `string` |  | BCP 47 tag for dates and percentages. |

### buildGanttRows

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(tasks, timeZone?)` | `(GanttTask[], string) => GanttRow[]` |  | The outline in order with WBS codes, day numbers, rolled-up group dates and duration-weighted progress. |

## Behavior

- One scroll container with a sticky column and header, so the outline, the time scale and the bars can never drift apart.
- Groups take their dates from their children and their progress from the children's duration-weighted average; a collapsed group inherits its children's dependency lines.
- Late means unfinished past its end date or finishing after its baseline; the larger slip is shown in the danger tone with a Late Nd label.
- Read-only by design: there is no drag to move or resize. Scale changes and the first layout keep the today line in view.

## Motion

- First view wipes each bar in from its start over 300ms on the expo ease-out, 20ms apart and capped at the eighth row; links and labels fade in after.
- Pointing at or focusing a task darkens its dependency lines and quiets unrelated bars in 150ms; the tooltip follows on the follow spring through motion values.
- Reduced motion shows the finished chart at once; collapsing and keyboard moves are always instant.

## Accessibility

- One tab stop: Up and Down move between rows, Home and End jump, Left collapses a group or moves to the parent, Right expands or enters it, Enter and Space toggle a group or activate a task.
- Each bar is named with its WBS code, dates, duration, progress, lateness, baseline and predecessors; focus scrolls it clear of the pinned column and header.
- Late tasks carry a text label as well as the tone, milestones are diamonds, and a visually hidden table repeats the whole schedule including collapsed rows.
