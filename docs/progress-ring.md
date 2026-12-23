# Progress Ring

Circular progress with a rolling percentage that closes into a drawn tick.

```bash
npx shadcn@latest add weareparagon/baseford-ui/progress-ring
```

Source: [components/ui/progress-ring.tsx](../components/ui/progress-ring.tsx)

## Usage

```tsx
import { ProgressRing } from "@/components/ui/progress-ring";

<ProgressRing value={percent} size="lg" aria-label="All transfers" />

// Icon-sized, beside a file name
<ProgressRing value={program.progress} size="sm" aria-label={program.name} />

// Size not known yet
<ProgressRing value={null} aria-label="Waiting for the controller" />
```

## Props

### ProgressRing

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | Current value. null spins a short arc until the size is known. |
| `min` | `number` | `0` | Start of the range. |
| `max` | `number` | `100` | End of the range. Reaching it turns the ring into a tick. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 20px (icon size), 40px or 64px, with 2, 3 or 4px strokes. |
| `showValue` | `boolean` | `true for md and lg` | The rolling percentage in the center. |
| `error` | `boolean` | `false` | The work stopped. The arc and number turn the danger color and hold where they stopped. |
| `children` | `ReactNode` |  | Custom center content, e.g. an icon or a count. The completion tick still takes over at the end. |
| `getAriaValueText` | `(formatted: string, value: number \| null) => string` |  | What screen readers hear. By default the percentage, "failed" or "Complete". |

## Behavior

- The arc is one circle with a normalized path length, so the same 0–100 dash maths works at every size; a zero-length arc is hidden so round caps never leave a dot at 0%.
- At max the arc closes, the number steps aside and a tick draws in its place. The arc turns the success color, so a glance at a list tells done from not done.
- Values outside min–max are clamped; a non-finite value spins instead of drawing a broken arc.
- The sm size has no number: it is meant to sit in an icon's slot beside the text that says the rest.

## Motion

- The arc eases to each new value over 480ms (ease-out-quart), so frequent updates read as one continuous sweep.
- Completion is sequenced: the arc closes, the number blurs out after 240ms, the tick springs in at 300ms and draws over 340ms, and the ring settles with a single 6% scale at 380ms.
- Indeterminate: a 28% arc turns once every 0.9s, linear, in CSS so it keeps turning under load.
- Reduced motion: digits don't roll, nothing scales or spins; the indeterminate arc holds still and breathes its opacity over 2.4s.

## Accessibility

- Built on the Progress primitive: role="progressbar" with aria-valuenow, min and max. Name it with aria-label or aria-labelledby.
- aria-valuetext says "Complete" at the end and appends "failed" on error, so the state isn't carried by color alone.
- The SVG and the rolling number are aria-hidden.
