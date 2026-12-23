# Mission Clock

Zone clocks and a T-minus timer on one second-aligned tick, with Zulu, Julian and DTG.

```bash
npx shadcn@latest add weareparagon/baseford-ui/mission-clock
```

Source: [components/ui/mission-clock.tsx](../components/ui/mission-clock.tsx)

## Usage

```tsx
import { MissionClock, ClockZone, EventTimer } from "@/components/ui/mission-clock";

<MissionClock label="Operations floor clocks">
  <ClockZone label="Local" />
  <ClockZone label="Zulu" timeZone="UTC" date="dtg" />
  <ClockZone label="Tromsø site" timeZone="Europe/Oslo" date="julian" />
  <EventTimer label="Range window" to="2026-11-24T15:45:00Z" />
</MissionClock>
```

## Props

### MissionClock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 15, 22 or 32px digits (one step smaller on phones). |
| `label` | `string` | `"Clocks"` | Accessible name for the group. |

### ClockZone

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the room calls it: Local, Zulu, Plant 2. |
| `timeZone` | `string` | `"local"` | An IANA zone, "UTC", or "local". An unknown zone shows dashes, not another zone's time. |
| `showSeconds` | `boolean` | `true` | Seconds, dimmed one step. |
| `date` | `"date" \| "julian" \| "dtg" \| "none"` | `"date"` | TUE 24 NOV, the ordinal date 2026-328, or a date-time group 241530ZNOV26. |
| `showOffset` | `boolean` | `true` | The offset from UTC beside the label. |
| `zoneLetter` | `string` |  | Override the date-time group's zone letter. By default Z, A to M east, N to Y west, J off the hour. |

### EventTimer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `to` (required) | `Date \| number \| string` |  | T-0. Counted to, then from. |
| `label` | `string` | `"Event"` | Caption and accessible name. |
| `prefix` | `string` | `"T"` | The letter before the sign: T, L, H, E. |
| `heldAt` | `Date \| number \| string \| null` |  | Freeze the count at this instant and show the hold flag. Slip `to` by the held time when you release. |
| `onZero` | `() => void` |  | Called once when the count crosses zero while mounted. |

### useNow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `()` | `number \| null` |  | The shared tick: ms now, updated just after each second boundary, null on the server. Also exported: zoneTime, formatDtg, militaryZoneLetter, eventSeconds, formatEventTime. |

## Behavior

- Every clock on the page reads one timer that fires just after each wall-clock second, so all zones turn over on the same frame. It stops while the tab is hidden and re-reads the time on return.
- The server renders dashes in the same mono cells as the digits, so hydration is clean and nothing changes width when the time arrives.
- The event count is the whole seconds from T-0, floored: T−00:00:01, T+00:00:00, T+00:00:01. No doubled zero and no skipped second across the crossing.
- Zones are computed with Intl, so daylight saving and half-hour offsets are right; day of year and the date-time group use the zone's own calendar date.
- When the strip wraps, the rule at the start of each new row is clipped, so rows never begin with a divider.

## Motion

- Only the digit that changed moves: 45% of its height and a fade, 110ms on the expo ease-out. Clocks roll upward, a T-minus count rolls downward.
- Crossing zero washes the timer once in the hover color for 900ms. Nothing else on the strip ever animates.
- Reduced motion: digits change in place and the wash shortens to 500ms.

## Accessibility

- The strip and each zone are named groups; the time is a <time> element read to the minute with weekday, date and day of year.
- The event timer is role=timer; a polite status region speaks only at T zero, on a hold and on release.
- Hold is pause bars and a word in the warning tone, never the tone alone.
