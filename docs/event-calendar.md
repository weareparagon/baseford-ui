# Event Calendar

Month view that packs multi-day bars and chips into lanes, overflowing into a day list.

```bash
npx shadcn@latest add weareparagon/baseford-ui/event-calendar
```

Source: [components/ui/event-calendar.tsx](../components/ui/event-calendar.tsx)

## Usage

```tsx
import { EventCalendar } from "@/components/ui/event-calendar";

<EventCalendar
  events={events}
  onEventsChange={setEvents}
  onEventClick={(event) => router.push(`/work-orders/${event.id}`)}
  className="h-[560px]"
/>
```

## Props

### EventCalendar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `events` | `CalendarEvent[]` |  | Controlled events. Each has id, title, start, end (exclusive), and optional allDay, location, description, tone and status. |
| `defaultEvents` | `CalendarEvent[]` | `[]` | Uncontrolled starting events. |
| `onEventsChange` | `(events: CalendarEvent[]) => void` |  | Called with the full list after an event is created. |
| `onEventCreate` | `(event: CalendarEvent) => void` |  | Called with the new all-day event once its title is confirmed. |
| `onEventClick` | `(event: CalendarEvent) => void` |  | Called when an event's details open, or when it is picked from a day's list. |
| `month` | `Date` |  | Controlled visible month; any date inside it. |
| `defaultMonth` | `Date` | `today` | Uncontrolled starting month. |
| `onMonthChange` | `(month: Date) => void` |  | Called with the first of the month after navigating. |
| `locale` | `string` | `browser language` | Drives month and weekday names, times and the first day of the week. |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` |  | Override the locale's week start. 0 is Sunday. |
| `fixedWeeks` | `boolean` | `false` | Always six rows. Off, a five-week month gets taller rows and more lanes per day. |
| `loading` | `boolean` | `false` | Pulsing skeleton chips in place of events; navigation keeps working. |
| `readOnly` | `boolean` | `false` | Events open, days list their events, nothing is created. |
| `today` | `Date` |  | Pin today for tests and screenshots. |
| `labels` | `{ today?, previousMonth?, nextMonth?, newEvent?, create?, titlePlaceholder? }` |  | Visible and accessible strings, for translation. |

### layoutWeek

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `weekStart` (required) | `Date` |  | First day of the week row. Returns { visible, hidden, perDay }: placed segments, the +N count per day, and every event per day. |
| `events` (required) | `CalendarEvent[]` |  | Events to pack. Multi-day bars take the top lanes; timed events stack under them by start time. |
| `lanes` (required) | `number` |  | Lanes that fit. A day with more gives its last lane to the +N count. |

## Behavior

- Lanes are measured from the real row height, so a taller calendar shows more chips before a day collapses into “+N more”; a multi-day bar is hidden only when it can't fit on every day it crosses.
- Clicking an empty part of a day drops a dashed draft chip there and opens a title field beside it; the chip mirrors what you type and becomes the event on Enter. A click that only dismisses an open popover never starts a new one.
- Under 480px wide the chips become up to three dots per day and a tap opens that day's list, which holds every event and the New event action.
- Weeks follow the month (five or six rows) unless fixedWeeks is set, and popovers are bounded by the calendar, scrolling their list with a fade when a day is long.

## Motion

- Month changes slide the grid 24px in the direction of travel over 280ms on the expo ease-out while the old month leaves in 180ms; the title rises or falls 8px with a 2px blur that clears.
- Keyboard navigation across a month edge swaps the grid instantly, because arrow keys are repeated and motion there reads as lag.
- The draft chip pops in on the pop spring from 0.96 with a 2px blur; the created event lands with a hairline ring that fades over 900ms. Popovers grow from their anchor, 200ms in and 150ms out.
- Reduced motion keeps short crossfades for the grid, title, chips and popovers and drops travel, scale and blur.

## Accessibility

- A grid of days with one tab stop: arrows move by day and week, Home and End to the week's edges, PageUp and PageDown by month (Shift for a year), Enter opens the day's list and N starts a new event.
- Each day is labeled with its full date and event count, and today carries aria-current="date"; chips are a pointer shortcut, and every event is reachable from the day's list.
- Popovers take focus on open (the first event, or the title field) and return it to the day on close; the month title is a polite live region.
