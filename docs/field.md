# Field

Label, control, hint and error that speak up on blur, not on every keystroke.

```bash
npx shadcn@latest add weareparagon/baseford-ui/field
```

Source: [components/ui/field.tsx](../components/ui/field.tsx)

## Usage

```tsx
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

<Field name="email" required>
  <FieldLabel>Work email</FieldLabel>
  <FieldControl type="email" placeholder="a.mehta@readiness-mx.example" autoComplete="email" />
  <FieldDescription>The sign-in link goes here.</FieldDescription>
  <FieldError messages={{ valueMissing: "Enter their work email" }} />
</Field>
```

## Props

### Field

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` |  | Identifies the value when the surrounding form is submitted. |
| `required` | `boolean` | `false` | Makes the control required and marks the label, so the rule is written once. |
| `validationMode` | `"onBlur" \| "onChange" \| "onSubmit"` | `"onBlur"` | When the value is checked. Submitting a Base UI Form always checks every field. |
| `validate` | `(value, formValues) => string \| string[] \| null \| Promise<…>` |  | Custom rule, run after the native constraints pass. Return the message to show. |
| `invalid` | `boolean` |  | Force the invalid state, e.g. from a server response. |
| `disabled` | `boolean` | `false` | Disables the control and dims every part. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Height of the control: 28, 32 or 36px. |

### FieldLabel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `optional` | `boolean` | `false` | Adds a quiet “Optional” after the label, for forms where most fields are required. |

### FieldControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `start` | `ReactNode` |  | Leading icon or fixed text, such as “https://”. |
| `end` | `ReactNode` |  | Trailing unit, status or button. |
| `confirmFix` | `boolean` | `true` | Draws a brief tick when a value that was invalid becomes valid. |
| `size` | `"sm" \| "md" \| "lg"` |  | Overrides the Field’s size. |
| `inputClassName` | `string` |  | Classes for the inner input; className styles the box. |
| `…input props` | `React.ComponentProps<"input">` |  | type, placeholder, autoComplete, defaultValue, value, onValueChange and the rest. |

### FieldDescription

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | One line on format or purpose. Linked to the control with aria-describedby. |

### FieldError

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` | `Partial<Record<ValidityKey, ReactNode>>` |  | Your wording per native failure (valueMissing, typeMismatch, tooShort…). Others fall back to the validation message. |
| `match` | `boolean \| ValidityKey` |  | Show only for one failure, with children as the message. true always shows it. |
| `children` | `ReactNode` |  | A fixed message. Leave it out to show the current validation message. |

## Behavior

- Errors wait for blur or submit. Once one is showing, fixing the value clears it as you type, so the field forgives faster than it complains.
- Tabbing past an untouched required field stays quiet; submitting the form flags it and focuses the first invalid control.
- The error keeps its last message while it collapses, so the space never empties before it closes.
- Required is declared once on Field: it sets the input’s required attribute and draws the label’s mark, which turns red when the field is invalid.

## Motion

- The error opens from zero height with grid rows over 240ms on the expo ease-out, pulling in the field’s 6px gap as it grows, so fields below glide instead of jumping; the text settles 4px down as it fades in.
- It collapses in 160ms on ease-in-out, faster than it arrived.
- Fixing an error draws a tick in the control (pop spring, 300ms path), holds for 1.6s and leaves. Reduced motion keeps the fades and drops the height, travel and draw.

## Accessibility

- The label, description and error are wired to the control by Base UI (label for, aria-describedby, aria-invalid).
- The required mark is hidden from screen readers; the input’s native required state is announced instead.
- Errors are shown as text with an icon, never color alone. Disabled fields drop out of the tab order.
