# Date Picker

Type “next fri” or pick from the calendar; it reads back before committing.

```bash
npx shadcn@latest add weareparagon/baseford-ui/date-picker
```

Source: [components/ui/date-picker.tsx](../components/ui/date-picker.tsx)

## Usage

```tsx
import { DatePicker } from "@/components/ui/date-picker";

const [due, setDue] = useState<Date | null>(null);

<DatePicker
  label="Due"
  value={due}
  onValueChange={setDue}
  min={new Date()}
  shortcuts={[{ label: "Priority, 3 days", date: (today) => addDays(today, 3) }]}
  name="due"
/>
```

## Props

### DatePicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Date \| null` |  | Controlled date. |
| `defaultValue` | `Date \| null` | `null` | Uncontrolled starting date. |
| `onValueChange` | `(date: Date \| null) => void` |  | Called when a typed date is committed, a day is picked, or the field is cleared. |
| `label` | `ReactNode` |  | Visible label, tied to the input. |
| `description` | `ReactNode` |  | Hint under the field. Yields to the live read-back while typing and to errors. |
| `placeholder` | `string` | `locale pattern` | Defaults to the locale's numeric order, e.g. mm/dd/yyyy or dd.mm.yyyy. |
| `min` | `Date` |  | Earliest date. Typing an earlier one explains the limit instead of committing. |
| `max` | `Date` |  | Latest date. |
| `isDateDisabled` | `(date: Date) => boolean` |  | Days that can't be chosen, typed or picked. |
| `shortcuts` | `{ label: string; date: (today: Date) => Date }[]` |  | Quick picks above the calendar. Ones outside the limits disable themselves. |
| `formatOptions` | `Intl.DateTimeFormatOptions` | `{ day, month: "short", year }` | How a committed date is written back into the field. |
| `locale` | `string` | `browser language` | Formatting, parsing order, month names and the calendar's week start. |
| `weekStartsOn` | `0–6` |  | Override the calendar's first day of the week. |
| `clearable` | `boolean` | `true` | Shows a clear button while there's a value. |
| `invalid` | `boolean` | `false` | Marks the field invalid from outside, e.g. after submit. |
| `errorMessage` | `ReactNode` |  | Shown in the message line while invalid is set. |
| `name` | `string` |  | Submits the date as YYYY-MM-DD in a hidden input. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `disabled` | `boolean` | `false` | Dimmed, not focusable. |
| `readOnly` | `boolean` | `false` | Readable and selectable text; the calendar won't open. |
| `required` | `boolean` |  | Marks the label and the input as required. |

### parseDateInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` (required) | `string` |  | What was typed. Returns a Date or null. |
| `options` (required) | `{ locale?: string; today: Date }` |  | Locale decides numeric order and month names; today anchors relative words and missing years. |

## Behavior

- Reads ISO (2026-03-12), the locale's numeric order (3/12, 12.03.26, 12032026), month names in the locale or English (12 Mar, March 12 2026) and relative words (today, tomorrow, in 3 days, 3 weeks, +2w, next fri). A missing year means this year.
- While typing, the message line reads the date back (Tue, Oct 13, 2026 ↵) so you can see how it was understood before Enter or blur commits it; then the field rewrites it in the display format.
- Unreadable or out-of-range input keeps your text and says what to do (“Pick Sep 22 or later”); Escape puts the last good date back.
- Opening the calendar commits a readable draft first, so the calendar opens on the day you typed. Enter only stops form submission while there's a draft to read.
- One message line is reserved under the field, so hints and errors never push the form around; quiet read-only fields drop it.

## Motion

- The calendar grows from the field in 200ms on the expo ease-out from 96% and 4px up, and closes in 150ms; CSS transitions, so it reverses mid-flight.
- Picking a day with the pointer lets its fill pop (200ms) and closes 140ms later, so you see what you chose; picking by keyboard closes on the same frame.
- Messages swap in place with a 4px drop and fade over 200ms; the clear button scales in from 75% with a 2px blur. Reduced motion keeps the fades and closes instantly.

## Accessibility

- A labeled text input with aria-describedby on the message line, which is a polite live region; aria-invalid follows errors.
- ArrowDown in the input, or the calendar button, opens the popover with focus on the selected or current day; Escape closes it and focus returns to the input (not on touch, to keep the keyboard down).
- The calendar button's name includes the chosen date. The clear button stays out of the tab order; select-all and delete does the same.
