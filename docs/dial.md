# Dial

Rotary knob with drag, wheel and keys, a bipolar arc and rolling readout.

```bash
npx shadcn@latest add weareparagon/baseford-ui/dial
```

Source: [components/ui/dial.tsx](../components/ui/dial.tsx)

## Usage

```tsx
import { Dial } from "@/components/ui/dial";

<Dial label="Fan" defaultValue={72} unit="%" />

// Bipolar: the arc fills out from the center.
<Dial label="Offset" min={-3} max={3} step={0.1} origin={0} unit=" °C" />
```

## Props

### Dial

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Controlled value. |
| `defaultValue` | `number` | `origin ?? min` | Uncontrolled starting value. |
| `onValueChange` | `(value: number) => void` |  | Called on every change, including mid-drag. |
| `onValueCommitted` | `(value: number) => void` |  | Called once a gesture settles: pointer released, key pressed, wheel idle for 260ms. Only when the value actually changed. |
| `min` | `number` | `0` | Lowest value. |
| `max` | `number` | `100` | Highest value. |
| `step` | `number` | `1` | Granularity. Drags accumulate below it, so slow moves still arrive. |
| `largeStep` | `number` | `range / 10` | Step for Shift+Arrow and Page Up/Down. |
| `origin` | `number` | `min` | Where the arc fill starts. Set to the center for pan or gain; a tick marks it. |
| `resetValue` | `number` | `defaultValue ?? origin` | Restored by double-click, Delete or Backspace. |
| `label` | `ReactNode` |  | Visible name under the readout; labels the slider. Without it, pass aria-label. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 40, 56 or 72px across. The hit area never drops below 44px. |
| `dragMode` | `"vertical" \| "circular"` | `"vertical"` | Drag up or right to raise, or turn it around its center. |
| `sensitivity` | `number` | `200` | Pixels of vertical drag that cover the full range. |
| `format` | `Intl.NumberFormatOptions` |  | Number formatting for the readout and the spoken value (scientific notation is not supported). |
| `locale` | `Intl.LocalesArgument` |  | Locale for formatting. Defaults to the runtime locale. |
| `unit` | `string` |  | Suffix such as " dB" or "%". |
| `formatDisplay` | `(value: number) => { value: number; prefix?: string; suffix?: string } \| string` |  | Custom readout, e.g. L 12 / C / R 30 for pan. A string renders as fixed text. |
| `getValueText` | `(value: number) => string` |  | Spoken value. Defaults to the readout text. |
| `disabled` | `boolean` | `false` | Dims the dial and removes it from the tab order. |
| `readOnly` | `boolean` | `false` | Focusable and announced, but ignores input. |
| `name` | `string` |  | Submits the value with a form through a hidden input. |

## Behavior

- Grabbing never jumps the value: drags move it relative to where it was, in both vertical and circular modes. Shift slows any gesture to a tenth for fine moves.
- Turning back from a limit moves the value on the first pixel instead of making you unwind the overshoot first.
- The wheel only adjusts a focused dial (click or Tab to it), so scrolling a page full of knobs never snags on one.
- Double-click, Delete or Backspace return to the reset value; the knob glides back rather than snapping.

## Motion

- Pushing past min or max leans the pointer up to 6° further on a damped curve, then settles on the snappy spring (520/38) when you let go or turn back: the end stop feels physical.
- Reset glides the pointer and the arc together on the soft spring (260/28). Drag, keys and wheel are 1:1 with no easing.
- The readout rolls its digits in 420ms on the expo ease-out for discrete changes, and follows the hand without rolling while dragging. The knob squashes to 0.96 while held.
- Reduced motion drops the lean, the squash and the reset glide; values change instantly and the readout swaps without rolling.

## Accessibility

- role=slider with aria-valuemin/max/now and aria-valuetext from the readout ("L 12", "+3.5 dB"), named by its visible label.
- Arrows step, Shift+Arrow and Page Up/Down take large steps, Home/End jump to the limits, Delete resets.
- Focus ring sits in the gap between knob and arc, so it never merges with the fill. Pointer presses focus without showing it.
