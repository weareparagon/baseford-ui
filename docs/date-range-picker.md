# Date Range Picker

Two months, presets that sweep the range in, and a draft until Apply.

```bash
npx shadcn@latest add weareparagon/baseford-ui/date-range-picker
```

Source: [components/ui/date-range-picker.tsx](../components/ui/date-range-picker.tsx)

## Usage

```tsx
import { DateRangePicker } from "@/components/ui/date-range-picker";

const [range, setRange] = useState<{ start: Date; end: Date } | null>(null);

<DateRangePicker value={range} onValueChange={setRange} max={new Date()} maxDays={365} />
```

## Props

### DateRangePicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `{ start: Date; end: Date } \| null` |  | Controlled range. |
| `defaultValue` | `{ start: Date; end: Date } \| null` | `null` | Uncontrolled starting range. |
| `onValueChange` | `(range) => void` |  | Called on Apply. Everything inside the popover is a draft until then. |
| `presets` | `{ label: string; range: (today: Date) => { start, end } }[] \| false` | `defaultPresets` | Shortcuts down the side (a scrolling row on phones). Ones outside min, max or maxDays disable themselves. |
| `min` | `Date` |  | Earliest selectable day. |
| `max` | `Date` |  | Latest selectable day, e.g. today for analytics. |
| `maxDays` | `number` |  | Longest range in days. Further days disable once a start is picked. |
| `isDateDisabled` | `(date: Date) => boolean` |  | Days that can't be an endpoint. |
| `locale` | `string` | `browser language` | Names, digits, week start and the range format (Intl formatRange). |
| `weekStartsOn` | `0–6` |  | Override the locale's week start. |
| `placeholder` | `string` | `"Pick dates"` | Trigger text while empty. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Popover alignment to the trigger. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px trigger. |
| `name` | `string` |  | Submits name[start] and name[end] as YYYY-MM-DD. |
| `labels` | `{ apply?, cancel?, presets? }` |  | Strings for translation. |
| `disabled` | `boolean` | `false` | Disables the trigger. |

### defaultPresets

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(array)` | `DateRangePreset[]` |  | Today, Yesterday, Last 7 / 30 / 90 days, This month (to date), Last month, Year to date. Spread it to extend. |

## Behavior

- Picking is a draft: Cancel, Escape or clicking away drops it, Apply (or ⌘/Ctrl+Enter anywhere in the popover) commits. Apply stays disabled until the range has an end.
- The active preset is worked out from the dates, so drawing Sep 16–22 by hand lights Last 7 days, and the trigger then says “Last 7 days” with the dates beside it.
- Months open with the range's end in the right-hand one; presets move the calendar to show their range. Under 640px it's one month with presets in a scrolling row.
- Custom ranges read through Intl formatRange (“Aug 3 – 14, 2026”), so each locale collapses shared months and years its own way.

## Motion

- Choosing a preset slides one pill down the list on the snappy spring and fades the range in day by day from its start over 280ms, the end landing last. Drawing a range yourself shows a live preview instead.
- The day count rolls with NumberFlow; the trigger springs to its new width on Apply while its label fades up 4px, so the text never stretches.
- The popover grows from the trigger in 200ms (expo ease-out) and leaves in 150ms. Reduced motion removes the spring, the sweep and the travel.

## Accessibility

- Presets are a toggle group: one tab stop, arrow keys between them, pressed state announced. The calendar is a labeled grid with the full keyboard model.
- The trigger's name carries the current range and preset; the footer summary is a polite live region, so each pick is read back.
- Focus lands on a day when the popover opens and returns to the trigger when it closes.
