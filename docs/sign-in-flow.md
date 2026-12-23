# Sign-in Flow

Email first, then a password or emailed code, in a card that glides between heights.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sign-in-flow
```

Source: [components/ui/sign-in-flow.tsx](../components/ui/sign-in-flow.tsx)

## Usage

```tsx
import { SignInFlow } from "@/components/ui/sign-in-flow";

<SignInFlow
  title="Sign in to Readiness"
  onEmailSubmit={async (email) => (await lookup(email)).method} // "password" | "code"
  onPasswordSubmit={(email, password) => signIn(email, password)}
  onSendCode={(email) => sendCode(email)}
  onCodeSubmit={(email, code) => verify(email, code)}
  onSuccess={() => router.push("/")}
/>
```

## Props

### SignInFlow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onEmailSubmit` | `(email: string) => Promise<"password" \| "code" \| void>` |  | Look the account up. Resolve the method it signs in with; throw with a message to show it under the email field. |
| `onPasswordSubmit` | `(email: string, password: string) => Promise<void>` |  | Throw with a message to show it under the password, which stays typed and selected for the next try. |
| `onCodeSubmit` | `(email: string, code: string) => Promise<void>` |  | Runs as soon as the last digit lands. Throw to flag the code, which clears itself after a moment. |
| `onSendCode` | `(email: string) => Promise<void>` |  | Sends a fresh code. Enables Resend and, with onCodeSubmit, “Email me a code” on the password step. |
| `onForgotPassword` | `(email: string) => void` |  | Shows a Forgot password? link beside the password label. |
| `onSuccess` | `(email: string) => void` |  | Called once the password or code is accepted and the done state is showing. |
| `title` | `ReactNode` | `"Sign in"` | Heading on the email step. |
| `description` | `ReactNode` |  | One line under the heading. |
| `step` | `"email" \| "password" \| "code" \| "done"` |  | Controlled step. Pair with onStepChange. |
| `defaultStep` | `SignInStep` | `"email"` | Where an uncontrolled flow starts. |
| `onStepChange` | `(step: SignInStep) => void` |  | Called on every move between steps. |
| `defaultEmail` | `string` | `""` | Prefill, e.g. from an invite link or the last sign-in. |
| `defaultMethod` | `"password" \| "code"` | `"password"` | Used when onEmailSubmit resolves nothing. |
| `codeLength` | `number` | `6` | Digits in the emailed code. |
| `resendCooldown` | `number` | `30` | Seconds before another code can be requested. |
| `providers` | `ReactNode` |  | Other sign-in buttons, set above the email field with an “or” rule. |
| `footer` | `ReactNode` |  | Under the email step, e.g. a link to create an account. |
| `doneTitle` | `ReactNode` | `"Signed in"` | Heading of the done state. |
| `doneDescription` | `ReactNode` | `"Taking you to your workspace…"` | What happens next. |

### useCapsLock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(returns)` | `{ capsLock: boolean; onKey: (e) => void; reset: () => void }` |  | Wire onKey to a field’s onKeyDown and onKeyUp, and reset to its onBlur. |

## Behavior

- Each request carries a ticket: going back, or starting another request, voids the old one, so a slow answer for an address you already changed can’t move you forward.
- A wrong password keeps what was typed and selects it, so the next attempt replaces it in one keystroke. A wrong code stays on screen in red for 900ms, then clears and returns to the first digit.
- The resend countdown reads the clock rather than counting ticks, so a throttled background tab still lands on the right second; its label sits in a fixed-width cell so the row never shifts.
- The password step carries a hidden username field with the email, so password managers save and fill against the right account. Caps Lock shows a hint while you type.
- Every busy button keeps its width: the label blurs out under a spinner, and the button ignores further presses without looking disabled.

## Motion

- Steps slide 20px in the direction of travel with a 2px blur that clears, 320ms on the expo ease-out; the old step leaves in 140ms so the two never blur together.
- The card’s height glides between steps over 340ms on the in-out curve, starting from wherever it is if interrupted; at rest it is auto, so errors grow it naturally.
- Code digits pop in on the pop spring and pulse in a wave while verifying; the countdown rolls its digits; the done check draws in 400ms.
- Reduced motion keeps 150ms crossfades and drops the slide, blur, height glide, pop and draw.

## Accessibility

- Fields use Base UI Field and OTP Field: labels, aria-invalid and the error message are linked for you, and Enter submits every step.
- Focus follows the flow: into the password or first digit on the way forward, back to the email (selected) on the way back, and onto the Signed in heading at the end.
- A polite live region announces each step and each resent code; the show-password control is a toggle button with aria-pressed.
- Leaving steps become inert immediately, so neither a click nor Tab can land on something on its way out.
