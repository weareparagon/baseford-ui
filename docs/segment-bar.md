# Segment Bar

A part-to-whole bar with patterned segments, a target marker and a linked legend.

```bash
npx shadcn@latest add weareparagon/baseford-ui/segment-bar
```

Source: [components/ui/segment-bar.tsx](../components/ui/segment-bar.tsx)

## Usage

```tsx
import { SegmentBar } from "@/components/ui/segment-bar";

<SegmentBar
  label="Fleet readiness"
  unit="aircraft"
  target={{ value: 75, label: "Goal" }}
  segments={[
    { label: "Mission capable", value: 17, tone: "success" },
    { label: "Partially mission capable", value: 6, tone: "warning" },
    { label: "Not mission capable", value: 5, tone: "danger" },
  ]}
/>
```

## Props

### SegmentBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the bar measures. The heading, and the name of the bar and its table. |
| `segments` (required) | `Segment[]` |  | { label, value, id?, tone?, pattern? }, drawn in order. Tone is for meaning only; neutral segments step down the ink ramp. |
| `total` | `number` |  | The whole, when it is more than the sum. The remainder is drawn as empty track. |
| `unit` | `string` |  | Noun after the total: "aircraft", "each". |
| `target` | `{ value: number; label?: string; through?: number }` |  | A marker at a share of the total, 0 to 100, that the first `through` segments (default 1) should reach. The header says met or how many points short. |
| `legend` | `boolean` | `true` | Show the legend. Without it the same table is kept for screen readers only. |
| `size` | `"sm" \| "md"` | `"md"` | md is a 10px bar with 28px legend rows; sm is 6px and 24px, for nesting in a card. |
| `value` | `string \| null` |  | The pinned segment id, controlled. |
| `defaultValue` | `string \| null` | `null` | The pinned segment when uncontrolled. |
| `onValueChange` | `(id: string \| null) => void` |  | Called when a legend row is pressed. Pressing the pinned row releases it. |

### getSegments

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `segments` (required) | `Segment[]` |  | Returns { rows, total, reached, gap, summary }: shares, rounded percentages, the distance to target and the sentence a screen reader hears. |
| `options` | `{ total?, target?, unit? }` |  | The same total, target and unit the bar takes. |

## Behavior

- Neighbours never differ by ink alone: fills cycle solid, hatch, dots and hollow by position unless a segment sets its own pattern.
- A sliver is still a fact, so no segment with a value draws narrower than 3px; a zero-value segment keeps its legend row and leaves the bar.
- Negative values count as zero, and a total smaller than the sum is ignored rather than overflowing the track.
- In a narrow panel the target note and total wrap under the label rather than squeezing it; long legend labels truncate while counts and shares stay in their columns.

## Motion

- When values change the segments re-flow on the soft spring (520/52, mass 0.7), the seams sliding rather than the bar redrawing, and the counts and shares roll with NumberFlow.
- Pointing at or focusing a segment or its legend row lights the pair and dims the others, to 30% on the bar and 50% in the legend, over 100ms.
- Reduced motion resizes segments at once; the dimming is an opacity change and stays.

## Accessibility

- The bar is an image whose label is the whole story in one sentence: each segment's count and share, the total, and whether the target is met.
- The legend is a table of segment, count and share. Each row header is a toggle button (aria-pressed) that pins its segment, so the highlight works without hover; Tab moves through the rows and Enter or Space pins.
- On touch the legend rows grow to 36px and a tap pins.
