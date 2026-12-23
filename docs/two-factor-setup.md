# Two-factor Setup

Scan, verify and save recovery codes in one card that glides between steps.

```bash
npx shadcn@latest add weareparagon/baseford-ui/two-factor-setup
```

Source: [components/ui/two-factor-setup.tsx](../components/ui/two-factor-setup.tsx)

## Usage

```tsx
import { TwoFactorSetup } from "@/components/ui/two-factor-setup";

<TwoFactorSetup
  issuer="Readiness"
  account={user.email}
  secret={enrollment.secret}
  qrCode={<img src={enrollment.qrDataUrl} alt="" />}
  onVerify={(code) => api.confirmTotp(code)} // resolves the recovery codes
  onDone={() => router.push("/settings/security")}
/>
```

## Props

### TwoFactorSetup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `secret` (required) | `string` |  | The base32 key, shown in groups of four for people who can’t scan. Copies without spaces. |
| `onVerify` (required) | `(code: string) => Promise<string[] \| void>` |  | Runs as the last digit lands. Resolve the recovery codes; throw with a message to show it under the code. |
| `issuer` | `string` | `"your account"` | Your product’s name, used in the copy and the downloaded file. |
| `account` | `string` |  | The label the authenticator will show, usually the email. |
| `qrCode` | `ReactNode` |  | Your real QR code. Without it a placeholder is drawn from the secret. |
| `recoveryCodes` | `string[]` | `[]` | Used when onVerify resolves nothing. |
| `onDone` | `() => void` |  | Shows a Done button on the final step. |
| `step` | `"scan" \| "verify" \| "recovery" \| "done"` |  | Controlled step. Pair with onStepChange. |
| `defaultStep` | `TwoFactorStep` | `"scan"` | Where an uncontrolled setup starts. |
| `onStepChange` | `(step: TwoFactorStep) => void` |  | Called on every move. |
| `codeLength` | `number` | `6` | Digits the authenticator shows. |

### formatSecret

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `secret` (required) | `string` |  | Returns the key in groups of four: “JBSW Y3DP EHPK 3PXP”. |

## Behavior

- The QR tile is dark-on-light in both themes, because not every scanner reads an inverted code.
- A wrong code stays up in red for 900ms, then clears and returns to the first digit; the message says codes change every 30 seconds, which is almost always why.
- Copying or downloading the recovery codes ticks “I’ve saved these” for you. Finishing without saving doesn’t disable anything: it says, in place, to copy or download first.
- The downloaded file names the product and account, the date, and that each code works once.
- There’s a way back from the code to the QR code, but not from the recovery codes: by then two-factor is on and the codes are real.

## Motion

- Steps slide 20px the way you’re going with a 2px blur, 320ms on the expo ease-out; the card’s height glides 360ms on the in-out curve, from wherever it is if interrupted.
- The progress segment fills from the left over 400ms and the step number rolls; the placeholder QR draws top to bottom once in 700ms; recovery codes rise 4px in a 30ms stagger, once.
- Digits pop in on the pop spring and pulse while checking; the final shield’s tick draws in 400ms. Reduced motion keeps short fades and renders every other frame instantly.

## Accessibility

- The QR is an image named “QR code for your authenticator app”, with the typed key one disclosure away (Base UI Collapsible). The key has a labeled copy button.
- The code uses Base UI OTP Field inside a Field, so the error is linked and each digit is announced by position.
- Focus moves to the first digit on verify, to the recovery heading after, and to the confirmation at the end; the progress bar reports “Step 2 of 3, Verify”.
- Codes are an ordered list; the checkbox is a Base UI Checkbox inside its label, with a 44px touch target.
