# Spinner

Arc, dots and pixel-grid spinners drawn on the icon grid, so they swap for icons.

```bash
npx shadcn@latest add weareparagon/baseford-ui/spinner
```

Source: [components/ui/spinner.tsx](../components/ui/spinner.tsx)

## Usage

```tsx
import { Spinner } from "@/components/ui/spinner";

<Spinner />

// In place of a button's icon: the button already says it's busy.
<button aria-busy>
  <Spinner label="" size="sm" />
  Saving…
</button>

// Someone typing, or a background sync.
<Spinner variant="dots" label="R. Okafor is typing" />
<Spinner variant="grid" delay={150} />
```

## Props

### Spinner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"ring" \| "dots" \| "grid"` | `"ring"` | A breathing arc for actions, a dot wave for someone typing, a pixel grid for background work. |
| `size` | `"sm" \| "md" \| "lg" \| number` | `"md"` | 14, 16 or 20px, the icon sizes. A number sets pixels. |
| `label` | `string` | `"Loading"` | Announced as a status. An empty string makes it decorative, for when the parent already has aria-busy. |
| `delay` | `number` | `0` | Milliseconds before it fades in. Use 150 when the work might finish first. |

## Behavior

- Drawn on the same 16-unit grid as the icon set, so a spinner can take an icon's slot without the control changing width or height.
- Takes currentColor: it is as quiet or as loud as the text beside it.
- delay fades it in only after that many milliseconds, so fast work never flashes a spinner and needs no timer in your code.
- Pure CSS with no state, so it keeps turning while the main thread is busy, which is when it is on screen.

## Motion

- Ring: the arc turns once every 1.1s (linear) while its length breathes between 8% and 46% every 1.5s; the two periods never line up, so the loop doesn't look mechanical.
- Dots rise 2.5 units in a 1.1s wave, 140ms apart. The grid lights in a diagonal wave, 100ms per step, scaling from 0.78.
- Every spinner enters with a 180ms fade from 0.8 scale on the expo ease-out.
- Reduced motion stops all turning and travel; the mark holds still and breathes its opacity over 2.4s, so it still reads as working.

## Accessibility

- role="status" with a visually hidden label, so screen readers hear what is loading rather than an unnamed graphic.
- label="" hides it from assistive tech entirely; put aria-busy and the words on the parent instead.
- The SVG is always aria-hidden and unfocusable.
