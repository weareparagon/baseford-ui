# Timeline

Activity grouped by day on a rail, where new events grow in at the top.

```bash
npx shadcn@latest add weareparagon/baseford-ui/timeline
```

Source: [components/ui/timeline.tsx](../components/ui/timeline.tsx)

## Usage

```tsx
import { Timeline } from "@/components/ui/timeline";

<Timeline
  events={[
    { id: "e3", date: "2026-09-22T14:02:00Z", icon: <CircleCheck />, tone: "success", title: <><b>R. Okafor</b> resolved the incident</> },
    { id: "e2", date: "2026-09-22T13:40:00Z", actor: { name: "Jonas Lindqvist" }, title: <><b>J. Lindqvist</b> acknowledged</> },
    { id: "e1", date: "2026-09-22T13:35:00Z", icon: <Warning />, tone: "danger", title: "Row F rack inlet above 27 °C", details: <AlertBody /> },
  ]}
  hasMore={cursor !== null}
  onLoadMore={fetchOlder}
/>
```

## Props

### Timeline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `events` (required) | `TimelineEvent[]` |  | Newest first. Grouped under Today, Yesterday, a weekday, then a date, in the viewer's time zone. |
| `hasMore` | `boolean` | `false` | Continues the rail, dashed, into a Show older activity button. |
| `onLoadMore` | `() => void` |  | Called by Show older activity. |
| `loadingMore` | `boolean` | `false` | Spinner over the button label, at the same width. |
| `loading` | `boolean` | `false` | Skeleton rows in the item's geometry. |
| `empty` | `ReactNode` | `"No activity yet"` | Shown when there are no events. |
| `stickyHeaders` | `boolean` | `true` | Day headers stick in the scroll container. Set --timeline-surface to the background behind them. |
| `locale` | `string` | `"en-US"` | For day labels, times and relative ages. |

### TimelineEvent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable key. Ids that arrive later, and are newer than everything shown, animate in. |
| `date` (required) | `Date \| string \| number` |  | When it happened. |
| `title` (required) | `ReactNode` |  | The event; <b> inside it is set at medium weight for the actor. |
| `description` | `ReactNode` |  | One line under the title. |
| `details` | `ReactNode` |  | Tucked behind a Details disclosure. |
| `icon` | `ReactNode` |  | 14px glyph in the rail node. A dot when omitted. |
| `actor` | `{ name: string; avatarSrc?: string }` |  | Draws the node as an avatar instead. |
| `tone` | `"neutral" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | Colors the node icon, for meaning only. |

### useNow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(none)` | `() => number \| null` |  | A shared 30-second clock; null on the server and during hydration. |

## Behavior

- Ages read as “Just now”, “4m ago” and “2h ago” for four hours, then as a time of day, since the header already names the day. The absolute date and time is on hover, and every timeline shares one 30-second clock.
- Labels are computed on the client only: the server renders UTC, and the local regrouping swaps in at hydration without an animation.
- Only news animates. Events present when the list first shows (after loading) are history; older pages appended at the bottom don't pulse either.
- The rail starts at the first node, runs through day headers and stops at the last node, or goes on dashed when there is more history to load.

## Motion

- A new event grows from zero height in 340ms on ease-out-expo, pushing history down instead of jumping it; its content drops 6px and unblurs, the node springs from 0.6, and one ring expands once to mark it.
- Details open with the panel height and opacity over 220ms (150ms closing) while the chevron turns 90°. Clipping is only on while things grow, so sticky headers and focus rings are never cut.
- Reduced motion swaps growth for a 200ms fade, and drops the drop, blur, spring, ring and the height transition on Details.

## Accessibility

- Each day is a section named by its label, with an ordered list of events. Times are <time> elements with a machine-readable dateTime and the full date as a title.
- Details is a disclosure button with aria-expanded, reachable in reading order; the loading skeleton is aria-busy and says “Loading activity”.
- Tone never carries meaning alone: the icon and the words in the title say what happened.
