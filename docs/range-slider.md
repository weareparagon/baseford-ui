# Range Slider

Two thumbs whose labels merge when close, synced with typed min and max.

```bash
npx shadcn@latest add weareparagon/baseford-ui/range-slider
```

Source: [components/ui/range-slider.tsx](../components/ui/range-slider.tsx)

## Usage

```tsx
import { RangeSlider } from "@/components/ui/range-slider";

<RangeSlider
  aria-label="Rack inlet temperature"
  defaultValue={[24, 32]}
  min={15}
  max={35}
  step={0.5}
  minDistance={1}
  format={{ style: "unit", unit: "celsius", maximumFractionDigits: 1 }}
  onValueCommitted={applyFilter}
/>
```

## Props

### RangeSlider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `[number, number]` |  | Controlled range. Pair with onValueChange. |
| `defaultValue` | `[number, number]` | `[min, max]` | Uncontrolled starting range. |
| `onValueChange` | `(value: [number, number]) => void` |  | Every change, including each frame of a drag. |
| `onValueCommitted` | `(value: [number, number]) => void` |  | Once per gesture or committed field. Fetch results here. |
| `label` | `ReactNode` |  | Visible label for the range. Without it, pass aria-label. |
| `min` | `number` | `0` | Lowest value. |
| `max` | `number` | `100` | Highest value. |
| `step` | `number` | `1` | Granularity of drags, keys and typed values. |
| `largeStep` | `number` | `step × 10` | Taken with Shift+Arrow and Page Up/Down. |
| `minDistance` | `number` | `step` | Smallest allowed gap between the ends, in value units. Thumbs stop against it. |
| `inputs` | `boolean` | `true` | Min and max fields under the track, kept in sync both ways. |
| `endLabels` | `[string, string]` | `["Minimum", "Maximum"]` | Field labels and each thumb's accessible name. |
| `formatValue` | `(value: number) => string` |  | Text for the floating labels and aria-valuetext. |
| `format` | `Intl.NumberFormatOptions` |  | Shared by the labels and the fields, so “$120” reads the same everywhere. |
| `locale` | `Intl.LocalesArgument` |  | Locale for formatting and parsing typed values. |
| `disabled` | `boolean` | `false` | Dims everything and ignores input. |

## Behavior

- The two value labels are measured; once they would touch they fold into one centered “$120 – $145” label, and split again as the thumbs part.
- Labels follow their thumb but clamp to the track, so “$50” at the far left never hangs off the edge.
- Typing keeps a local draft: a half-typed number never drags a thumb. Enter, blur, arrows or the wheel commit it, snapped to the step and clamped against the other end and the minimum distance.
- Thumbs stop against each other at minDistance instead of pushing, so dragging one end never moves the other.

## Motion

- Merging: the pair slides 6px toward each other and fades while the joined label scales from 0.95, 150ms expo ease-out, both ways.
- Track presses, typed values and external changes (Clear) glide thumbs, fill and labels over 200ms; drags and keys are instant.
- The grabbed thumb swells to 1.25 with a 4px ring; the other stays put. Reduced motion keeps fades and drops scale, slide and glide.

## Accessibility

- Two Base UI thumbs, each named from endLabels (“Price per night, minimum”) with aria-valuetext from the formatter.
- Arrows step, Shift+arrows and Page Up/Down take the large step, Home and End jump; a keyboard step that would break minDistance is refused rather than half-applied.
- The fields are Base UI number fields with visible labels, so the range can be set exactly without dragging at all. Floating labels are aria-hidden duplicates.
