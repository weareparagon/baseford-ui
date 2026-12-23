# Date Field

Typed date in the locale's order, with stepping digits and plain-word errors.

```bash
npx shadcn@latest add weareparagon/baseford-ui/date-field
```

Source: [components/ui/date-field.tsx](../components/ui/date-field.tsx)

## Usage

```tsx
import { DateField } from "@/components/ui/date-field";

const [examined, setExamined] = useState<Date | null>(null);

<DateField label="Last examined" value={examined} onValueChange={setExamined} max={new Date()} showWeekday={false} name="examined" />
```

## Props

### DateField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Date \| null` |  | Controlled date. A half-typed date isn't wiped when the value stays null. |
| `defaultValue` | `Date \| null` | `null` | Uncontrolled starting date. |
| `onValueChange` | `(date: Date \| null) => void` |  | Called with a complete, valid, in-range date, or null when it can't form one. |
| `label` | `ReactNode` |  | Visible label; names the group and focuses the first empty segment when clicked. |
| `description` | `ReactNode` |  | Hint under the field, replaced by errors. |
| `min` | `Date` |  | Earliest date. Earlier ones stay typed and say “Pick … or later”. |
| `max` | `Date` |  | Latest date. |
| `locale` | `string` | `browser language` | Segment order and separators (mm/dd/yyyy, dd.mm.yyyy, yyyy/mm/dd), segment names and the weekday. |
| `placeholders` | `{ day?, month?, year? }` | `{ "dd", "mm", "yyyy" }` | Placeholder letters, for translation. |
| `showWeekday` | `boolean` | `true` | A quiet weekday after a complete date. |
| `invalid` | `boolean` | `false` | Marks the field invalid from outside. |
| `errorMessage` | `ReactNode` |  | Shown while invalid is set. |
| `name` | `string` |  | Submits the date as YYYY-MM-DD in a hidden input. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `disabled` | `boolean` | `false` | Dimmed; segments leave the tab order. |
| `readOnly` | `boolean` | `false` | Segments can be focused and read, not changed. |
| `required` | `boolean` |  | Marks the label and each segment as required. |

## Behavior

- Typing auto-advances as soon as a segment can't take another digit: 4 in the month jumps on, 1 waits for a second digit; a digit that would overflow (month 13) starts the segment again.
- A day the month doesn't have is kept and explained (“February 2031 has 28 days”) instead of being silently changed; leaving a half-filled field says “Enter a full date”.
- Pasting 2026-03-14, or three numbers in the locale's order, fills every segment. Two typed year digits become this century on blur. Separator keys (/ . - space) jump to the next segment.
- Segments sit in mono so dd, 07, yyyy and 2026 are the same width: filling the field never nudges anything along.

## Motion

- Arrow keys tick the digits 7px in the direction of the step with a fade over 140ms, so holding ArrowUp reads as counting; typed digits replace in place with no motion.
- The weekday slides in 4px and fades over 200ms once the date is complete; errors drop in 4px. Reduced motion keeps only the fades.

## Accessibility

- A labeled group of spinbuttons named from Intl.DisplayNames (Tag, Monat, Jahr in German), with value text such as “9, September” and “Empty”.
- Each segment is a tab stop, like the native input. ArrowUp/Down step with wrap-around (Shift or PageUp/Down in bigger steps), Home/End jump to the ends, Left/Right move, Backspace clears and walks back.
- Segments are contenteditable with inputmode=numeric, so phones show the number pad; input from virtual keyboards is read through beforeinput.
