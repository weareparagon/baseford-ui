# Week Grid

Time grid where overlaps sit side by side and you drag to create, move or resize.

```bash
npx shadcn@latest add weareparagon/baseford-ui/week-grid
```

Source: [components/ui/week-grid.tsx](../components/ui/week-grid.tsx)

## Usage

```tsx
import { WeekGrid } from "@/components/ui/week-grid";

<WeekGrid
  events={events}
  onEventsChange={setEvents}
  onEventChange={(event) => api.workOrders.reschedule(event.id, event.start, event.end)}
  className="h-[640px]"
/>
```

## Props

### WeekGrid

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `events` | `CalendarEvent[]` |  | Controlled events: id, title, start, end (exclusive), and optional allDay, location, description, tone and status. Events of 24 hours or more sit in the all-day row. |
| `defaultEvents` | `CalendarEvent[]` | `[]` | Uncontrolled starting events. |
| `onEventsChange` | `(events: CalendarEvent[]) => void` |  | Called with the full list after any create, move or resize. |
| `onEventCreate` | `(event: CalendarEvent) => void` |  | Called with the new event once its title is confirmed. |
| `onEventChange` | `(event: CalendarEvent, previous: CalendarEvent) => void` |  | Called after a drag or keyboard move or resize, with the event before and after. |
| `onEventClick` | `(event: CalendarEvent) => void` |  | Called when an event's details open. |
| `date` | `Date` |  | Controlled anchor; the range shown is the week (or run of days) containing it. |
| `defaultDate` | `Date` | `today` | Uncontrolled anchor. |
| `onDateChange` | `(date: Date) => void` |  | Called with the new anchor after navigating. |
| `days` | `number` | `7, or 3 under 560px` | Days side by side, 1 to 7. A full week starts on the locale's first day; fewer start at the anchor. |
| `hourHeight` | `number` | `48` | Pixels per hour. |
| `snapMinutes` | `number` | `15` | Every drag and nudge snaps to this. |
| `defaultDuration` | `number` | `30` | Minutes for an event made with a single click or N. |
| `scrollToHour` | `number` |  | Hour to open at. Defaults to 90 minutes before now. |
| `locale` | `string` | `browser language` | Weekday names, hour labels, times and the week start. |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` |  | Override the locale's week start. 0 is Sunday. |
| `loading` | `boolean` | `false` | Pulsing skeleton blocks in each day; navigation keeps working. |
| `readOnly` | `boolean` | `false` | Events open, but nothing is created, moved or resized. |
| `now` | `Date` |  | Pin the clock for tests and screenshots. |
| `labels` | `{ today?, previous?, next?, allDay?, newEvent?, create?, titlePlaceholder? }` |  | Visible and accessible strings, for translation. |

### layoutDay

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `day` (required) | `Date` |  | The day to lay out. Returns segments with start and end minutes, col, cols and span. |
| `events` (required) | `CalendarEvent[]` |  | Timed events; overnight events are clipped into one segment per day. |
| `minVisual` | `number` | `20` | Short events count as at least this many minutes when deciding overlaps, so tiny blocks never cover each other. |

## Behavior

- Overlapping events share their group's columns and widen into any neighboring column that stays free for their whole length. An overnight event splits at midnight, with squared corners where it continues.
- Drag on empty time to create (snapping to 15 minutes, upward or downward), click for a 30-minute event, drag a block to move it across days, or pull its bottom edge to resize. Escape cancels any drag; near the top or bottom edge the grid scrolls under the pointer.
- On touch a drag starts after a 380ms press, so a swipe still scrolls the grid. A strip on the right of every day is always empty, so there's somewhere to press even on a crowded afternoon.
- The current-time line ticks on the minute, with a time pill in the gutter that hides the nearby hour label. Under 560px the grid shows three days, and more than two all-day lanes collapse behind a +N count.

## Motion

- Blocks share a layout id with their drag ghost, so a dropped, nudged or newly created event springs into its column (stiffness 520, damping 38) and its neighbors reflow on the same spring.
- While dragging, the lifted block steps between 15-minute snaps with its live range and leaves a dashed placeholder where it came from. The draft inverts to the foreground color so the range being drawn is unmistakable.
- Week changes slide the days 24px over 280ms on the expo ease-out and leave in 180ms; the gutter stays put. Popovers grow from the block, 200ms in and 150ms out.
- Reduced motion makes layout changes instant and keeps short crossfades for the range and popovers.

## Accessibility

- Every event is a button labeled with its title, day, time and place, and opens a details dialog that returns focus to it.
- Alt with the arrow keys moves the focused event by 15 minutes or a day, and Alt+Shift+Up or Down changes its length; focus follows it and a polite live region reads out the new time.
- N creates an event at the next free slot today, or 9 AM on the first day, and opens its title field. Day headers mark today with aria-current="date".
