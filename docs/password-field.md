# Password Field

Reveals with an eye that slashes itself, keeps the caret, warns on Caps Lock.

```bash
npx shadcn@latest add weareparagon/baseford-ui/password-field
```

Source: [components/ui/password-field.tsx](../components/ui/password-field.tsx)

## Usage

```tsx
import { PasswordField } from "@/components/ui/password-field";

<PasswordField label="Password" purpose="current" />

// Sign-up and change-password: managers offer to generate one.
<PasswordField
  label="New password"
  purpose="new"
  description="Use 12 or more characters."
  error={tooShort ? "Use at least 12 characters" : undefined}
/>
```

## Props

### PasswordField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | Visible label, linked to the input. Omit it only if you pass aria-label. |
| `purpose` | `"current" \| "new"` | `"current"` | Sets autocomplete to current-password or new-password, so managers fill or generate the right thing. |
| `description` | `ReactNode` |  | One line under the field. The error takes its place when there is one. |
| `error` | `ReactNode` |  | Marks the field invalid and shows this message, linked with aria-describedby. |
| `value` | `string` |  | Controlled value. Pair with onValueChange. |
| `defaultValue` | `string` |  | Uncontrolled starting value. |
| `onValueChange` | `(value: string) => void` |  | Called with the new value on every edit. |
| `revealed` | `boolean` |  | Controlled reveal state. |
| `defaultRevealed` | `boolean` | `false` | Uncontrolled starting reveal state. |
| `onRevealedChange` | `(revealed: boolean) => void` |  | Called when the eye is pressed or the form submits. |
| `capsLockWarning` | `boolean` | `true` | Show the Caps Lock pill while focused and masked. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |
| `name` | `string` | `"password"` | Form field name. Other input attributes (required, placeholder, ref, onChange…) go to the input. |
| `className` | `string` |  | Applied to the wrapper that holds the label, control and message. |

### useCapsLock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(none)` | `() => { capsLock, handlers }` |  | Spread handlers on any input to track Caps Lock from its key and mouse events. Resets on blur. |

## Behavior

- A mouse press on the eye doesn't take focus from the input, and the selection is saved and restored across the type swap, so the caret stays exactly where it was.
- Submitting the owning form masks the field again, so the browser offers to save it as a password and the plain text isn't left on screen while the request runs.
- Caps Lock can only be read from key and mouse events, so the pill appears on the first keystroke with it on, and only while the field is focused and masked.
- The error replaces the description in the same grid cell, so a field with a hint doesn't push the form down when it turns invalid.

## Motion

- The slash draws across the eye in 240ms on the expo ease-out while a mask cuts the outline beside it; hiding retracts it in 160ms. The pupil settles to 0.85 on the snappy spring.
- The revealed text resolves out of a 3px blur over 200ms, so the swap from dots to letters reads as one change, not a flash.
- The Caps Lock pill pops from 0.9 with a 2px blur on the pop spring and leaves in 120ms. Reduced motion draws the slash instantly, skips the blur and fades the pill.

## Accessibility

- The eye is a toggle button named Show password with aria-pressed and aria-controls, so its state is announced rather than its label changing under the reader.
- Built on Field and Input, so the label, description and error are wired to the input by id and work inside a Form.
- A polite live region says Caps lock is on when the pill appears.
