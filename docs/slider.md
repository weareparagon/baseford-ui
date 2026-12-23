# Slider

Thumb swells on grab, value rides above it, pressed track glides.

```bash
npx shadcn@latest add weareparagon/baseford-ui/slider
```

Source: [components/ui/slider.tsx](../components/ui/slider.tsx)

## Usage

```tsx
import { Slider } from "@/components/ui/slider";

<Slider label="Stop above spindle load" showValue defaultValue={80} formatValue={(v) => `${v}%`} />

// Stepped, with labeled marks you can press to jump to.
<Slider
  label="Max instances"
  min={1}
  max={20}
  marks={[1, 5, 10, 15, 20].map((v) => ({ value: v, label: v }))}
  onValueCommitted={save}
/>
```

## Props

### Slider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Controlled value. Pair with onValueChange. |
| `defaultValue` | `number` | `min` | Uncontrolled starting value. |
| `onValueChange` | `(value: number) => void` |  | Every change, including each frame of a drag. |
| `onValueCommitted` | `(value: number) => void` |  | Once per gesture: drag released, key pressed, track or mark label pressed. Save here. |
| `label` | `ReactNode` |  | Visible label, wired to the thumb. Without it, pass aria-label. |
| `showValue` | `boolean` | `false` | Formatted value opposite the label. |
| `min` | `number` | `0` | Lowest value. |
| `max` | `number` | `100` | Highest value. |
| `step` | `number` | `1` | Granularity of drags and arrow keys. |
| `largeStep` | `number` | `step × 10` | Taken with Shift+Arrow and Page Up/Down. |
| `marks` | `Array<number \| { value: number; label?: ReactNode }>` |  | Dots on the track that brighten once passed. Labeled marks print underneath and jump there when pressed. |
| `tooltip` | `"auto" \| "always" \| "never"` | `"auto"` | The value bubble: while dragging or keyboard focused, always, or never. |
| `formatValue` | `(value: number) => string` |  | Text for the readout, the bubble and aria-valuetext. Falls back to Intl.NumberFormat with format and locale. |
| `format` | `Intl.NumberFormatOptions` |  | Number formatting when formatValue isn't given. |
| `locale` | `Intl.LocalesArgument` |  | Locale for the default formatter. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 12, 16 or 20px thumb on a 4, 4 or 6px track. |
| `disabled` | `boolean` | `false` | Dims to 50% and ignores pointer and keyboard. |
| `name` | `string` |  | Submits the value with a surrounding form. |

## Behavior

- Pressing the track glides the thumb and fill to the point; the moment the pointer moves it becomes a drag and the thumb locks to the finger with no easing.
- While the bubble is up, the header readout fades out so the number lives in one place: by the thumb, where the eyes are.
- Grabbing the thumb off-center doesn't make it jump; it keeps the offset for the whole drag.
- Marks at the very ends skip the dot (it would smudge the rounded cap) but keep their label.

## Motion

- Thumb scales 1.1 on hover and 1.25 with a 4px ring on grab, 150ms expo ease-out, so the hold is felt before anything moves.
- Track-press glide: 200ms expo ease-out on the thumb position and fill width. Drags and keys are instant; motion there would read as lag.
- The bubble grows from the thumb: scale 0.9 → 1 and 4px up in 150ms, leaving in 100ms. Reduced motion keeps the fade and drops scale, travel and the glide.

## Accessibility

- Base UI thumb with a native range input: arrows step, Shift+arrows and Page Up/Down take the large step, Home and End jump to the ends.
- The visible label is wired to the thumb; aria-valuetext uses formatValue so it reads “8 instances”, not “8”.
- Mark labels are pointer shortcuts (tabIndex −1, hidden from screen readers) because the thumb already reaches every value; each one presses on a 32px-tall target.
- The thumb draws at 12–20px but presses land on a 44px target.
