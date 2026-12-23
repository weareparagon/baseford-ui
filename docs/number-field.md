# Number Field

Steppers you can hold, a label you can drag, digits that roll into place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/number-field
```

Source: [components/ui/number-field.tsx](../components/ui/number-field.tsx)

## Usage

```tsx
import { NumberField } from "@/components/ui/number-field";

<NumberField label="Quantity" unit="pcs" defaultValue={48} min={1} max={500} />

<NumberField
  label="Material budget"
  defaultValue={1200}
  step={50}
  format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
/>
```

## Props

### NumberField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | Visible label. Dragging it sideways scrubs the value. |
| `value` | `number \| null` |  | The value, when controlled. Pair with onValueChange. |
| `defaultValue` | `number` |  | The starting value, when uncontrolled. |
| `onValueChange` | `(value: number \| null, details) => void` |  | Called on every change; details.reason says whether it came from typing, a stepper, the keyboard, the wheel or a scrub. |
| `onValueCommitted` | `(value: number \| null, details) => void` |  | Called when a change settles: on blur, on releasing a stepper or ending a scrub. |
| `min` | `number` |  | Lowest value. The minus stepper disables when it's reached. |
| `max` | `number` |  | Highest value. The plus stepper disables when it's reached. |
| `step` | `number` | `1` | Amount per stepper press, arrow key and scrub step. Shift uses largeStep, Alt uses smallStep. |
| `largeStep` | `number` | `10` | Step with Shift held. |
| `unit` | `string` |  | A short unit after the number, like "GB" or "seats". Use format for currency and percent. |
| `format` | `Intl.NumberFormatOptions` |  | Formatting for both the input and the rolling digits. |
| `locale` | `Intl.LocalesArgument` |  | Locale for formatting and parsing. Set it when you server-render, so server and browser agree. |
| `description` | `ReactNode` |  | A hint under the field, linked to the input. |
| `scrub` | `boolean` | `true` | Let the label scrub the value when dragged. |
| `scrubSensitivity` | `number` | `4` | Pixels of drag per step. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall; the steppers stay square. |
| `allowWheelScrub` | `boolean` | `false` | Let the mouse wheel change the value while the field is focused and hovered. |
| `disabled` | `boolean` | `false` | Dims the field and ignores input. |
| `readOnly` | `boolean` | `false` | Shows the value flat, steppers unavailable, still focusable and selectable. |

## Behavior

- Holding a stepper steps once, waits 400ms, then repeats every 60ms; releasing commits once, not per step.
- The rolling digits draw over the real input, which keeps its caret and selection underneath. Typing hands the display back to the plain text; the next step, scrub or blur rolls again.
- Values typed past min or max are clamped when the field loses focus, and the digits roll to the clamped number so the correction is visible.
- The steppers disable at the bounds rather than silently doing nothing, and they're 44px tall on touch through an invisible extension.

## Motion

- Digits spin for 420ms on the expo ease-out, faster than the default so a held stepper or a quick scrub stays legible; they roll up when the value rises and down when it falls.
- The stepper icon squeezes to 0.8 for 75ms while pressed; the field's border and 3px halo come up while scrubbing, so the drag has a visible target.
- A small ↔ slides 2px in beside the label on hover to show it can be dragged. Reduced motion shows the digits without spinning and drops the icon squeeze.

## Accessibility

- Base UI NumberField: the input has the number field role description, ↑/↓ step, Shift and Alt change the step, Home and End jump to min and max.
- The label is a real label for the input; the rolling digits are aria-hidden, so screen readers read the input's own formatted value once.
- Steppers are labeled Increase and Decrease and expose disabled at the bounds.
