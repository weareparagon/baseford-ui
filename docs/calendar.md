# Calendar

Locale-true month grid that slides the way you travel and sweeps ranges in.

```bash
npx shadcn@latest add weareparagon/baseford-ui/calendar
```

Source: [components/ui/calendar.tsx](../components/ui/calendar.tsx)

## Usage

```tsx
import { Calendar } from "@/components/ui/calendar";

const [day, setDay] = useState<Date | null>(null);

<Calendar
  value={day}
  onValueChange={setDay}
  min={new Date()}
  isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
/>

// Two months, picking a range of up to 90 days.
<Calendar mode="range" numberOfMonths={2} maxDays={90} value={range} onValueChange={setRange} />
```

## Props

### Calendar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `"single" \| "range"` | `"single"` | One day, or a start and an end. |
| `value` | `Date \| null  ·  DateRange \| null` |  | Controlled selection. A DateRange is { start, end } with end null while the second day is being picked. |
| `defaultValue` | `Date \| null  ·  DateRange \| null` |  | Uncontrolled starting selection. |
| `onValueChange` | `(value) => void` |  | Called with the new day, or the range after each click. |
| `month` | `Date` |  | Controlled first visible month. Change it from outside and the grid still slides the right way. |
| `defaultMonth` | `Date` |  | Starting month. Defaults to the selection's month, then today's. |
| `onMonthChange` | `(month: Date) => void` |  | Called when the visible month changes. |
| `numberOfMonths` | `number` | `1` | Months side by side; they stack under 640px. |
| `min` | `Date` |  | Earliest selectable day. Earlier days are faint and navigation stops at its month. |
| `max` | `Date` |  | Latest selectable day. |
| `isDateDisabled` | `(date: Date) => boolean` |  | Days that can't be picked (booked, closed). Drawn struck through, still focusable. |
| `maxDays` | `number` |  | Range mode: longest range, in days. Days further from the start disable while the end is picked. |
| `locale` | `string` | `browser language` | Drives month and weekday names, digits and the first day of the week. |
| `weekStartsOn` | `0–6` |  | Override the locale's week start. 0 is Sunday. |
| `showOutsideDays` | `boolean` | `numberOfMonths === 1` | Faint days from the neighboring months. Clicking one moves there. |
| `fixedWeeks` | `boolean` | `true` | Always six rows, so the height never changes between months. |
| `showWeekNumbers` | `boolean` | `false` | ISO week numbers down the side. |
| `readOnly` | `boolean` | `false` | Navigable and readable, but days can't be picked. |
| `disabled` | `boolean` | `false` | Dimmed and out of the tab order. |
| `autoFocus` | `boolean` | `false` | Focus the selected (or today's) day on mount, for popovers. |
| `bare` | `boolean` | `false` | No card chrome, to sit inside another surface. |
| `labels` | `{ today?, previousMonth?, nextMonth? }` |  | Strings for the Today button and the arrows, for translation. |

## Behavior

- Week start comes from Intl week info, with a region table for browsers that lack it; names and digits come from Intl.DateTimeFormat, so de-DE starts on Monday and ar-EG counts in its own digits.
- Out-of-range days are faint; days refused by isDateDisabled are struck through, so booked and simply past read differently. Both stay focusable so arrow keys never skip.
- In range mode the band previews from the start to the pointer (or the keyboard focus); a click before the start flips the range instead of throwing it away.
- Today is read in the browser and rolls over at midnight; during server render the grid holds its exact footprint, so nothing shifts on hydration.
- A Today button appears only once you've navigated away from the current month.

## Motion

- Changing month slides the days 28px toward where you're going with a fade, 260ms on the expo ease-out; the leaving month clears in 160ms. Weekday names stay still.
- The picked day's fill grows from 60% in 200ms and leaves in 100ms, as CSS transitions, so a month that already holds the selection appears at rest.
- A range set from outside (a preset) fades in day by day from its start over 280ms, and the end fill lands as the wave arrives. A range you drew yourself doesn't replay.
- Arrow keys, PageUp/PageDown and Home/End change month instantly. Reduced motion keeps short fades and drops travel and the sweep.

## Accessibility

- Each month is a role=grid labeled by its caption, with full weekday names as column headers; the first caption is a polite live region, so paging announces the month.
- One day is tabbable. Arrows move by day and week, PageUp/PageDown by month (with Shift, by year), Home/End to the week's edges, Enter or Space picks.
- Days are buttons named with the full date; today has aria-current=date, picked days aria-selected, unavailable ones aria-disabled.
