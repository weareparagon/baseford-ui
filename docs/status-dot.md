# Status Dot

Presence dot whose shape morphs between states, so color is never the only signal.

```bash
npx shadcn@latest add weareparagon/baseford-ui/status-dot
```

Source: [components/ui/status-dot.tsx](../components/ui/status-dot.tsx)

## Usage

```tsx
import { StatusDot } from "@/components/ui/status-dot";

<StatusDot status="online" ping tooltip="On the alarm for 12 min" />

// Beside a name, with the word.
<StatusDot status="busy" showLabel labels={{ busy: "Do not disturb" }} />
```

## Props

### StatusDot

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"online" \| "away" \| "busy" \| "offline"` |  | Solid, crescent, bar or ring, in success, warning, danger or tertiary. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 8, 10 or 12px. |
| `ping` | `boolean` | `false` | A soft ring that keeps breathing out for live states. Ignored when offline; pauses off screen. |
| `showLabel` | `boolean` | `false` | The status word beside the dot, in a box as wide as the longest word. |
| `labels` | `Partial<Record<Status, string>>` |  | Replace any of the words, e.g. busy → Do not disturb. |
| `tooltip` | `string` |  | Detail on hover (Back at 2:30 PM). Also added to the accessible name, so touch and screen reader users get it too. |
| `ring` | `boolean` | `false` | A 2px cutout ring from --dot-cutout (default --frame) for sitting on an avatar. |

## Behavior

- Each status is cut from the same disc: online solid, away a crescent, busy a bar, offline a ring. It reads in grayscale and for color-blind people.
- The label reserves the width of the longest word, so a row never reflows when someone goes from Away to Do not disturb.
- The ping only runs while the dot is on screen, and never for offline, which has nothing live to signal.

## Motion

- Changing status morphs the cutout shapes on the snappy spring (520/38) while the color crossfades over 200ms: the ring closes to solid, the bar grows out of the center.
- The label slides 5px and unblurs in 200ms on the expo ease-out; the old word leaves upward in 120ms.
- Ping is the shared ping-soft keyframe (1.8s, to 2.4× and transparent). Reduced motion hides the ping, snaps the shape and keeps a 120ms fade on the word.

## Accessibility

- Without a visible label the dot is role="img" named by its status and tooltip: "Away, back at 2:30 PM".
- With showLabel the word is real text and the drawing is aria-hidden; tooltip detail is added as visually hidden text.
- The tooltip is supplementary and never the only place detail lives, since touch devices never show it.
