# Hold to Confirm

Press and hold to commit; the label flips color under the filling edge.

```bash
npx shadcn@latest add weareparagon/baseford-ui/hold-to-confirm
```

Source: [components/ui/hold-to-confirm.tsx](../components/ui/hold-to-confirm.tsx)

## Usage

```tsx
import { HoldToConfirm } from "@/components/ui/hold-to-confirm";


<HoldToConfirm icon={<Stop />} confirmedLabel="De-energized" onConfirm={() => openBreaker("PDU F-2B")}>
  Hold to cut
</HoldToConfirm>
```

## Props

### HoldToConfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  | The action as a verb. Also the accessible name. |
| `onConfirm` (required) | `() => void` |  | Called once, when the hold completes. |
| `duration` | `number` | `1200` | Milliseconds the press must be held. |
| `hint` | `string` | `"Hold to confirm"` | Shown after a tap that was too short, to teach the gesture. |
| `armedLabel` | `string` | `"Press again to confirm"` | Shown when a screen reader or switch sends a plain click; a second click confirms. |
| `confirmedLabel` | `string` | `"Done"` | Shown with a drawn tick once confirmed. |
| `icon` | `React.ReactNode` |  | Optional icon before the resting label. |
| `tone` | `"danger" \| "neutral"` | `"danger"` | Danger fills with the danger color; neutral with the foreground. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `resetAfter` | `number \| null` | `2000` | Milliseconds before returning to rest after confirming. null keeps the confirmed state. |

## Behavior

- Releasing early drains the fill from wherever it got to, faster than it filled; pressing again picks up from the current level rather than starting over.
- Dragging off the button, pointer cancel (a scroll on touch) and losing focus all count as letting go, so the only way to confirm is to mean it.
- A tap under 250ms swaps the label to the hint for 1.8s, so people who expected a click learn the gesture in place.
- Every label (resting, hint, armed, confirmed) is laid out in one grid cell: the width never changes. Long-press callouts and the context menu are suppressed on the control only.

## Motion

- The fill is a second copy of the face in inverted colors, revealed by a clip-path inset, so the text changes color exactly under the moving edge. Linear over the hold, because it measures time.
- The button sits pressed at 0.97 for the whole hold and eases back on release; the drain runs up to 500ms on the expo ease-out. The confirmed tick pops on the pop spring and draws in 340ms.
- Reduced motion keeps the fill, because it is the information, and drops the press scale, label travel, blur and path draw.

## Accessibility

- A Base UI Button. Hold Space or Enter to fill; the native click on those keys is swallowed so a quick press can't confirm.
- Assistive tech that can only click (VoiceOver double-tap, switch access) falls back to press-twice: the first click arms, the second confirms within 4s.
- aria-describedby says how long to hold, and a polite live region announces the armed and confirmed labels.
