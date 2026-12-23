# Severity Badge

One badge for priority and severity, each level with its own shape, tone and word.

```bash
npx shadcn@latest add weareparagon/baseford-ui/severity-badge
```

Source: [components/ui/severity-badge.tsx](../components/ui/severity-badge.tsx)

## Usage

```tsx
import { SeverityBadge, SeverityGlyph } from "@/components/ui/severity-badge";

<SeverityBadge level="critical" />
<SeverityBadge scale="priority" level="p2" variant="outline" />

// The shape alone, for a dense table cell or an alarm row.
<SeverityGlyph scale="condition" level="caution" label="Caution" />
```

## Props

### SeverityBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` (required) | `string` |  | A key of the scale: critical, high, medium, low, info by default. An unknown key draws a hollow ring with the key as its word, never a healthy state. |
| `scale` | `"severity" \| "priority" \| "precedence" \| "condition" \| SeverityScale` | `"severity"` | P1 to P4, flash to routine, critical to offline, or your own ordered levels (most severe first). |
| `variant` | `"soft" \| "outline" \| "solid" \| "glyph"` | `"soft"` | Wash, hairline, filled, or the shape alone with its word in a tooltip and the accessible name. |
| `size` | `"sm" \| "md"` | `"md"` | 18px or 20px tall. |
| `label` | `string` |  | Replace the word and keep the shape and tone, e.g. Sev 1. |
| `fixed` | `boolean` | `true` | Hold the width of the longest word in the scale, so a column lines up and a change moves nothing. Turn off for inline use. |
| `tooltip` | `string` |  | Detail on hover, also appended to the accessible name. |

### SeverityGlyph

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` | `string` |  | Look the shape and tone up from a scale. |
| `scale` | `SeverityScaleName \| SeverityScale` | `"severity"` | The scale the level belongs to. |
| `shape` | `"octagon" \| "square" \| "triangle" \| "diamond" \| "circle" \| "ring"` |  | Or draw a shape directly, for legends. |
| `tone` | `SeverityTone \| "current"` |  | Defaults to the level's tone; current follows the text color. |
| `size` | `number` | `12` | Edge length in px. |
| `label` | `string` |  | Spoken name. Without it the glyph is decorative. |

### resolveSeverity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(level, scale)` | `{ def, rank, keys, scale }` |  | The level's label, tone and shape, and its rank in the scale (0 is most severe, -1 unknown), for sorting and custom rows. |

## Behavior

- Shapes follow one vocabulary: barred octagon and square stop, triangle look, diamond note, circle fine, hollow ring not reporting. Tone never appears without its shape and word.
- The badge is as wide as the longest word in its scale by default, so a priority column aligns and a level change never shifts the row.
- A level that is not in the scale shows as a muted ring with the raw key, so bad data cannot pass for a healthy state.
- Solid amber and green take dark text in the light theme, where the frame color would not have the contrast.

## Motion

- On a level change the glyph swaps at scale 0.6 to 1 and the word rises 4px, 160ms on the expo ease-out; the old ones leave in 80ms.
- When the level gets worse, one 1px ring leaves the glyph (scale 1 to 2.6, 600ms) and is gone. A downgrade is silent.
- Reduced motion keeps a 100ms opacity swap and drops the scale, the travel and the ring.

## Accessibility

- The scale name is read before the word: Severity: Critical. The glyph itself is decorative.
- Glyph-only badges are role=img with the full name, and show the word in a tooltip on hover.
- Not focusable and not a control: put it inside the row or button that is.
