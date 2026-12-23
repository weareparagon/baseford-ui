# Async Button

Tracks the promise it starts: busy, tick or retry, without ever changing width.

```bash
npx shadcn@latest add weareparagon/baseford-ui/async-button
```

Source: [components/ui/async-button.tsx](../components/ui/async-button.tsx)

## Usage

```tsx
import { AsyncButton } from "@/components/ui/async-button";

<AsyncButton onClick={() => saveContact(contact)}>Save</AsyncButton>

// Say it your way, and put the reason for a failure next to the button.
<AsyncButton
  variant="secondary"
  pendingLabel="Releasing…"
  successLabel="Released"
  onClick={() => releaseJob("J-4127", "VMC-04")}
  onError={(e) => setError(e.message)}
>
  Release
</AsyncButton>
```

## Props

### AsyncButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  | The resting label. Stays the accessible name in every state. |
| `onClick` | `(event) => unknown` |  | Return a promise and the button tracks it. Return nothing and it acts like a plain button. |
| `pendingLabel` | `string` | `"Saving…"` | Shown with the spinner while the promise is pending. |
| `successLabel` | `string` | `"Saved"` | Shown with the drawn tick after it resolves. |
| `errorLabel` | `string` | `"Try again"` | Shown in the danger tone after it rejects. Pressing it runs the action again. |
| `status` | `"idle" \| "pending" \| "success" \| "error"` |  | Controlled state, e.g. from a form action. The button then only draws what you pass. |
| `icon` | `React.ReactNode` |  | Optional icon before the resting label. |
| `variant` | `"primary" \| "secondary"` | `"primary"` | Solid foreground fill, or a bordered surface. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |
| `successTimeout` | `number` | `1600` | Milliseconds the success state holds before returning to rest. |
| `errorTimeout` | `number` |  | Milliseconds before an error clears. Omitted, it stays until the next press. |
| `pendingDelay` | `number` | `150` | The spinner waits this long, so fast requests go straight to the tick. |
| `minPending` | `number` | `450` | Once the spinner shows, it stays at least this long so it never flickers. |
| `onSuccess` | `(result: unknown) => void` |  | Called with the resolved value. |
| `onError` | `(error: unknown) => void` |  | Called with the rejection, for an inline message beside the button. |

### useAsyncAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `{ successTimeout, errorTimeout, pendingDelay, minPending, onSuccess, onError }` |  | The same lifecycle without the button. Returns { status, visible, run, reset }: status for aria-busy and blocking, visible for what to draw. |

## Behavior

- Every state's row (icon and label) is laid out in one grid cell, so the button is as wide as its widest state and nothing beside it moves.
- Presses while pending or showing success are ignored, so a double click never sends two requests; the error state accepts a press as a retry.
- A request that answers within 150ms skips the spinner entirely and goes straight to the tick; a visible spinner stays at least 450ms so it never flashes.
- A synchronous onClick that returns nothing is treated as a plain click: no busy state, no fake success.
- Unmounting mid-request cancels every timer and drops the late result rather than setting state on a dead component.

## Motion

- Rows swap in place: the outgoing one rises 8px and blurs out in 160ms, the next arrives from below in 240ms on the expo ease-out.
- The tick pops on the pop spring from 0.6 and draws its stroke in 320ms; the retry arrow winds back a quarter turn as it arrives and leans 45° on hover.
- Busy dims the fill a step instead of dimming the whole button, because busy is not disabled. Reduced motion keeps a 150ms crossfade, a still spinner and no travel, scale or path draw.

## Accessibility

- A Base UI Button that stays focusable while busy (aria-disabled), so keyboard focus never falls to the page mid-request.
- aria-busy while pending; the accessible name stays the resting label, and a polite live region announces the pending, success and error labels.
- Enter and Space trigger it like any native button; the danger tone always comes with the retry icon and label, never color alone.
