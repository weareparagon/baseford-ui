# Two-step Confirm

Asks once in place, springs to fit the question, then quietly takes it back.

```bash
npx shadcn@latest add weareparagon/baseford-ui/two-step-confirm
```

Source: [components/ui/two-step-confirm.tsx](../components/ui/two-step-confirm.tsx)

## Usage

```tsx
import { TwoStepConfirm } from "@/components/ui/two-step-confirm";

<TwoStepConfirm
  confirmLabel="Remove Keiko?"
  confirmedLabel="Removed"
  onConfirm={() => removeFromRoster("k.tanaka")}
>
  Remove
</TwoStepConfirm>
```

## Props

### TwoStepConfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  | The first-step label, a verb. |
| `onConfirm` (required) | `() => void` |  | Called on the second press. |
| `confirmLabel` | `string` | `"Confirm"` | The question on the second step. Name the thing: "Remove Jonah?". |
| `confirmedLabel` | `string` | `"Done"` | Shown with a drawn tick after confirming. |
| `timeout` | `number` | `3000` | Milliseconds before the question withdraws itself. Paused while the pointer is on it. |
| `resetAfter` | `number \| null` | `1500` | Milliseconds the confirmed state holds. null keeps it, e.g. when the row is about to be removed. |
| `icon` | `React.ReactNode` |  | Optional icon on the first step. |
| `variant` | `"secondary" \| "ghost"` | `"secondary"` | Resting chrome. The question is always the solid danger fill. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `onArmedChange` | `(armed: boolean) => void` |  | Fires as the question opens and closes, to tint the row or reveal context. |

## Behavior

- A second press within 350ms of the first is treated as a double-click and ignored, so a nervous double-tap can never delete.
- The question withdraws after 3s, on Escape, on blur, or on a press anywhere else. Hovering pauses the countdown, because reading the question shouldn't cost you the answer.
- Each step's natural width is measured from hidden copies, so the button fits its current words exactly, and long names in the question stay unclipped.

## Motion

- Width springs between steps on the snappy spring (520/38); the labels trade places with an 8px rise and a 2px blur, 220ms in, 140ms out.
- A 2px hairline along the bottom drains linearly over the timeout and freezes while hovered: the time left is visible, not a surprise.
- The confirmed tick draws in 320ms. Reduced motion snaps the width, keeps a 150ms crossfade and drops travel, blur and the draw.

## Accessibility

- A Base UI Button; Enter or Space asks, Enter or Space again confirms, Escape withdraws and keeps focus on the button.
- The accessible name follows the visible step, and a polite live region reads the question with how to answer or cancel.
- The danger step is carried by its words as well as its color.
