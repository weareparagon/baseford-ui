# Passkey Button

Passkey sign-in whose glyph scans while the device prompt is open, with calm fallbacks.

```bash
npx shadcn@latest add weareparagon/baseford-ui/passkey-button
```

Source: [components/ui/passkey-button.tsx](../components/ui/passkey-button.tsx)

## Usage

```tsx
import { PasskeyButton } from "@/components/ui/passkey-button";

<PasskeyButton
  onAuthenticate={async (signal) => {
    const options = await fetch("/api/passkey/options").then((r) => r.json());
    const credential = await navigator.credentials.get({ publicKey: options, signal });
    await verifyOnServer(credential);
  }}
  onSuccess={() => router.push("/")}
  onFallback={() => setMethod("email")}
/>
```

## Props

### PasskeyButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onAuthenticate` (required) | `(signal: AbortSignal) => Promise<unknown>` |  | Run the ceremony with the signal and verify it. Resolve on success; reject to show the canceled or error state. The signal aborts on unmount. |
| `onSuccess` | `() => void` |  | Called after the check draws. |
| `onError` | `(error: unknown) => void` |  | Called with every rejection, cancels included, for logging. |
| `onFallback` | `() => void` |  | Offers “Sign in another way” when passkeys aren’t available, or after a cancel or failure. |
| `fallbackLabel` | `string` | `"Sign in another way"` | The fallback link’s text. |
| `label` | `string` | `"Sign in with passkey"` | Resting label. |
| `promptingLabel` | `string` | `"Waiting for passkey…"` | While the device prompt is open. Also announced. |
| `successLabel` | `string` | `"Signed in"` | After onAuthenticate resolves. |
| `retryLabel` | `string` | `"Try passkey again"` | After a cancel or failure. |
| `supported` | `boolean` |  | Override detection, e.g. when your server knows this account has no passkey. |
| `variant` | `"primary" \| "secondary"` | `"secondary"` | Filled, or bordered surface. |
| `disabled` | `boolean` | `false` | Steps the button back without explaining why. |

### usePasskeySupport

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(returns)` | `boolean` |  | Whether WebAuthn exists in this browser. True on the server, checked on the client without a hydration mismatch. |

## Behavior

- A dismissed or timed-out prompt (NotAllowedError) reads as a choice, not a failure: neutral copy, no red, and the button offers to try again. Other errors say what went wrong in the danger color.
- Without WebAuthn the button steps back, a line says this browser can’t use passkeys, and the fallback is offered straight away.
- Presses are ignored while the prompt is open or after success; the button stays focusable so focus is never dropped.
- Each attempt gets its own AbortController, and unmounting aborts it, so a late answer can’t land on a screen that has moved on.

## Motion

- While the device prompt is open, viewfinder corners close in on the pop spring and a bright band sweeps up and down through the glyph every 1.6s on the in-out curve. It runs only while waiting.
- The glyph swaps for a drawn check (340ms), labels trade places 5px with a 2px blur, and the glyph glides on the snappy spring to stay centered with the new label.
- Reduced motion drops the sweep, corners, glide and blur; the label change carries the state.

## Accessibility

- A native button with aria-busy while waiting and aria-disabled when unavailable, described by the note beneath it.
- A polite live region announces waiting, success and cancel; a failure is announced with role alert.
- The fallback is a real button, drawn as a link, with a hit area larger than its text.
