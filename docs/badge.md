# Badge

Status and count labels whose text, width and tone change in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/badge
```

Source: [components/ui/badge.tsx](../components/ui/badge.tsx)

## Usage

```tsx
import { Badge, BadgeCount, BadgeDot } from "@/components/ui/badge";

<Badge tone="success" dot>Complete</Badge>
<Badge variant="outline" size="sm">Shift 3</Badge>

<BadgeCount count={alarms} tone="danger" label={(n) => `${n} unacknowledged`}>
  <button aria-label={`Alarms, ${alarms} unacknowledged`}><Bell /></button>
</BadgeCount>
```

## Props

### Badge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"neutral" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | Semantic tones are for meaning only: a state, a risk, a result. |
| `variant` | `"soft" \| "outline" \| "solid"` | `"soft"` | A wash, a hairline for dense tables, or a fill for the one badge that must be seen. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 18, 20 or 24px tall. |
| `dot` | `boolean` | `false` | A leading dot in the tone. |
| `pulse` | `boolean` | `false` | Pulses the dot for live or running states. Implies dot. |
| `icon` | `ReactNode` |  | A leading icon at 12px (14px in lg). Replaces the dot. |

### BadgeCount

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` (required) | `number` |  | The number. Digits roll between values. |
| `max` | `number` | `99` | Above it the pill reads "99+"; screen readers still hear the real count. |
| `showZero` | `boolean` | `false` | Keep the pill at 0 instead of letting it scale away. |
| `tone` | `BadgeTone` | `"neutral"` | Tone of the pill. |
| `variant` | `"soft" \| "solid"` | `"solid"` | Fill or wash. |
| `size` | `"sm" \| "md"` | `"md"` | 16 or 18px tall. |
| `label` | `(count: number) => string` | `String(count)` | What the number means, for screen readers. |
| `children` | `ReactNode` |  | Pins the count to this element's top-right corner, ringed in the badge-ring CSS variable (the frame by default). |

### BadgeDot

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `BadgeTone \| "current"` | `"neutral"` | "current" follows the text color. |
| `pulse` | `boolean` | `false` | A soft ring pulses out, for live states only. |
| `size` | `number` | `6` | Diameter in px. |
| `label` | `string` |  | Spoken name, when no visible text says it ("Unread"). |

## Behavior

- A badge whose label changes (Queued → Building → Ready) swaps the word in place and glides to the new width, so neighbors move smoothly instead of jumping.
- Counts above max read "99+"; a count reaching zero scales away unless showZero is set.
- Solid fills pick their text color per theme for contrast: pale green and amber take the foreground in light, the frame color elsewhere.
- The pulse is reserved for live states and disappears under reduced motion; the dot and word still carry the state.

## Motion

- Labels lift out 5px with a 2px blur in 140ms while the new one rises in over 220ms (expo ease-out); the width follows on the snappy spring.
- Count digits roll with NumberFlow. When the count grows, the pill pops once to 1.14 over 320ms; it enters from 0.4 scale on the pop spring and leaves in 140ms.
- Tone changes cross-fade background, border and text color over 200ms. Reduced motion keeps short fades and drops the travel, blur, pop and pulse.

## Accessibility

- Plain text in a span, so it reads as part of whatever it labels. Put aria-live on a badge that updates on its own, as the deploy status does.
- BadgeCount renders the number aria-hidden with a visually hidden label ("4 unread"); icon buttons it's pinned to should carry the count in their own name.
- BadgeDot is hidden from assistive tech unless given a label, since the words beside it usually say the same thing.
