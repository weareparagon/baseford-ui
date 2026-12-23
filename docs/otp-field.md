# OTP Field

Six cells that take paste and autofill, ripple while checking, clear on failure.

```bash
npx shadcn@latest add weareparagon/baseford-ui/otp-field
```

Source: [components/ui/otp-field.tsx](../components/ui/otp-field.tsx)

## Usage

```tsx
import { OTPField, type OTPStatus } from "@/components/ui/otp-field";

const [status, setStatus] = useState<OTPStatus>("idle");

<OTPField
  label="Verification code"
  status={status}
  error="That code didn’t work. Try again or resend it."
  onValueChange={() => status === "error" && setStatus("idle")}
  onValueComplete={async (code) => {
    setStatus("verifying");
    setStatus((await verify(code)) ? "success" : "error");
  }}
/>
```

## Props

### OTPField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `length` | `number` | `6` | Number of cells. |
| `groupSize` | `number` | `3` | A separator after every n cells. 0 for none. |
| `value` | `string` |  | Controlled code. Pair with onValueChange. |
| `defaultValue` | `string` | `""` | Uncontrolled starting code. |
| `onValueChange` | `(value: string) => void` |  | Called on every edit, paste and the automatic clear after an error. |
| `onValueComplete` | `(value: string) => void` |  | Called when every cell is filled, by typing, paste or autofill. |
| `status` | `"idle" \| "verifying" \| "success" \| "error"` | `"idle"` | Verifying locks and ripples the cells, success tints them in sequence, error turns them danger and clears them. |
| `errorClearDelay` | `number` | `1100` | Milliseconds the wrong code stays visible before the cells empty and focus returns to the first. |
| `label` | `ReactNode` |  | Visible label for the first cell; the rest are named Digit n of 6. |
| `description` | `ReactNode` |  | One line under the cells. |
| `error` | `ReactNode` |  | Replaces the description while status is error. |
| `validationType` | `"numeric" \| "alpha" \| "alphanumeric"` | `"numeric"` | What each cell accepts; also picks the mobile keyboard. |
| `mask` | `boolean` | `false` | Draw dots instead of characters. |
| `size` | `"sm" \| "md"` | `"md"` | 36px or 44px tall cells. |
| `autoSubmit` | `boolean` | `false` | Submit the owning form when the code is complete. |
| `name` | `string` |  | Form field name for the hidden input. |

## Behavior

- Paste, SMS autofill (autocomplete one-time-code) and typing all distribute across the cells; separators and spaces in a pasted code are dropped.
- A wrong code stays on screen, in danger, for 1.1s so it can be read, then the cells empty and focus returns to the first cell. The message stays until the next keystroke.
- Cells hold 40px until the row runs out of room, then shrink together, so six cells and a separator fit a 320px phone.
- Verifying and success make the cells read-only, so a stray key can't change a code that's already being checked.

## Motion

- Each character pops in on the pop spring from 8px below at 0.8 scale with a 2px blur; a paste lands left to right, 35ms apart. Deleting is a 100ms fade and shrink.
- Verifying ripples the digits' opacity in a 1.1s loop, offset 90ms per cell. Success runs a 1.08 scale wave through the cells 50ms apart, with the tint stepping along with it.
- The caret is drawn, 1.5px wide, blinking in 1.06s steps. Reduced motion drops the pops, the ripple and the wave, stops the blink and keeps short fades.

## Accessibility

- Built on OTPField: one tab stop for the whole code, arrows move between cells, Backspace steps back, Home and End jump.
- The label points at the first cell; the others are named Digit 2 of 6 and so on. The description or error is linked with aria-describedby.
- A polite live region announces Verifying code, Code verified or the error.
