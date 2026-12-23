# Time Picker

Segmented time field in the locale's order, with rolling digits and a slot list.

```bash
npx shadcn@latest add weareparagon/baseford-ui/time-picker
```

Source: [components/ui/time-picker.tsx](../components/ui/time-picker.tsx)

## Usage

```tsx
import { TimePicker } from "@/components/ui/time-picker";

<TimePicker aria-label="Starts" defaultValue="09:30" interval={15} />

// An end-time field: the list starts after the start and shows each duration.
<TimePicker aria-label="Ends" value={end} onValueChange={setEnd} durationFrom={start} />
```

## Props

### TimePicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | Controlled time as "HH:mm" in 24-hour time. null is empty. |
| `defaultValue` | `string \| null` | `null` | Uncontrolled starting time. |
| `onValueChange` | `(value: string \| null) => void` |  | Called with a complete "HH:mm", or null when cleared or only partly filled. |
| `interval` | `number` | `30` | Minutes between the suggested times in the list. |
| `step` | `number` | `1` | Minutes the arrow keys move the minute segment, snapping to that grid. PageUp and PageDown move 10. |
| `min` | `string` |  | Earliest allowed time. The list starts here; earlier typed times are marked invalid. |
| `max` | `string` |  | Latest allowed time. The list ends here; later typed times are marked invalid. |
| `durationFrom` | `string \| null` |  | Start time for an end-time field. The list begins one interval later and each option shows its duration. |
| `isTimeDisabled` | `(value: string) => boolean` |  | Grays out options in the list, such as booked times. |
| `hourCycle` | `12 \| 24` |  | Forces 12 or 24-hour time. By default it follows the locale. |
| `locale` | `string` |  | BCP 47 locale for segment order, separators, AM/PM labels and durations. Defaults to the reader's. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall; 40px on touch screens at md. |
| `invalid` | `boolean` | `false` | Shows the error treatment and sets aria-invalid on every segment. |
| `disabled` | `boolean` | `false` | Dims the field and removes it from the tab order. |
| `readOnly` | `boolean` | `false` | Segments stay focusable and readable but can't change; the list button hides. |
| `name` | `string` |  | Submits the value with a form as "HH:mm". |
| `listLabel` | `string` | `"Show suggested times"` | Accessible name of the clock button that opens the list. |

## Behavior

- Segment order, separators and AM/PM words come from Intl, so it reads 9:30 AM in en-US, 09:30 in en-GB and 오후 1:45 in Korean. The server renders en-US and the client switches without a hydration mismatch.
- Typing moves on by itself once no further digit could fit (3 jumps to minutes, 1 waits for 10–12). A typed 12-hour hour with no AM/PM guesses from working hours: 7–11 is morning, 12–6 afternoon.
- The value is only reported once it's complete, so a half-typed time never reaches your state. Backspace clears a segment, then steps back to the previous one.
- Opening the list centers the chosen time, or the nearest one when the typed time is off the grid. On touch, where the segments have no keyboard, tapping the field opens the list.
- The field sits over an invisible widest time, so it never changes width as hours go from 9 to 10.

## Motion

- Arrow keys roll the changing digits the way you pressed (NumberFlow, 240ms expo ease-out); a wrap from 59 to 00 still rolls upward. Typed digits land instantly.
- The clock icon's hands point at the chosen time and sweep the short way round in 420ms on the in-out quart curve.
- The list grows from the field: scale 0.96, 4px travel and a 2px blur that clears, 200ms in and 150ms out, on CSS transitions so it reverses if interrupted. The selected tick draws its path in 280ms.
- Reduced motion drops the roll, the sweep, travel, scale and blur; values change in place and the list fades.

## Accessibility

- A group of spinbuttons with localized names (hour, minute, AM/PM from Intl.DisplayNames), value text and aria-invalid. Label the group with aria-label or aria-labelledby.
- Up and Down step, PageUp and PageDown jump, Home and End go to the ends, Left and Right move between segments, digits type, A and P set the period, Alt+Down opens the list.
- The list is a listbox with typeahead; Enter picks, Escape closes, and focus returns to where it came from. Handled keys don't leak to page shortcuts.
