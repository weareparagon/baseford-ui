# Zoom Control

Minus, rolling percentage and plus, with a type-or-pick menu and pinch zoom.

```bash
npx shadcn@latest add weareparagon/baseford-ui/zoom-control
```

Source: [components/ui/zoom-control.tsx](../components/ui/zoom-control.tsx)

## Usage

```tsx
import { ZoomControl } from "@/components/ui/zoom-control";

const canvas = useRef<HTMLDivElement>(null);
const [zoom, setZoom] = useState(1);

<div ref={canvas} tabIndex={0} style={{ scale: zoom }}>…</div>
<ZoomControl value={zoom} onValueChange={setZoom} fitValue={0.62} target={canvas} />
```

## Props

### ZoomControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Controlled scale, where 1 is 100%. |
| `defaultValue` | `number` | `1` | Uncontrolled starting scale. |
| `onValueChange` | `(value: number, reason: "button" \| "preset" \| "input" \| "shortcut" \| "wheel") => void` |  | The reason lets a canvas ease discrete jumps and follow pinches 1:1. |
| `min` | `number` | `0.1` | Lowest scale. Minus disables here. |
| `max` | `number` | `4` | Highest scale. Plus disables here. |
| `steps` | `number[]` | `10% … 400% ladder` | Stops the buttons and ⌘+ / ⌘− walk through, from wherever the value is. |
| `presets` | `number[]` | `[0.5, 1, 2]` | Quick picks in the menu. The current one is ticked. |
| `fitValue` | `number` |  | The scale that fits your content. Adds Zoom to fit and Shift+1. |
| `target` | `RefObject<HTMLElement \| null>` |  | The canvas: Ctrl/⌘ + wheel and trackpad pinch over it zoom; ⌘+ ⌘− ⌘0 and Shift+1 work while focus is inside it. |
| `side` | `"top" \| "bottom"` | `"bottom"` | Where the menu and tooltips open. Use top when docked at the bottom of a canvas. |
| `size` | `"sm" \| "md"` | `"md"` | 24px or 28px controls inside the group. |
| `disabled` | `boolean` | `false` | Dims the group and ignores input and gestures. |

## Behavior

- Click the percentage to type a zoom (the number is pre-selected) or pick a preset. Out-of-range numbers clamp, so 900 means as far as it goes; text that isn't a number says so under the field and keeps the menu open.
- Hold minus or plus to keep zooming: one step on press, then every 90ms after 400ms, stopping the moment a bound is reached.
- Buttons at a bound use aria-disabled rather than disabled, so a keyboard user who zooms to 400% keeps focus on the button instead of being dropped to the page.
- Pinch and Ctrl+wheel zoom multiplicatively and clamp each mouse notch to about 28%, so a wheel doesn't leap from 100% to 400%.

## Motion

- The percentage rolls its digits in 380ms on the expo ease-out for button, preset and shortcut changes, and stops rolling during a pinch so the readout keeps up.
- The menu grows from the trigger (0.96 → 1, 150ms expo) and leaves in 100ms; the chevron turns over while it is open.
- One highlight glides between menu rows on the follow spring (650/45) under the pointer and jumps instantly with the arrow keys. Buttons press to 0.92 in 75ms.
- Reduced motion removes the scaling and the glide; the menu fades and the digits swap in place.

## Accessibility

- A labeled group of Zoom out, a Zoom level trigger ("Zoom level 50%") and Zoom in, each with a tooltip that shows its shortcut.
- The menu field is a combobox: Up and Down move through the presets via aria-activedescendant, Enter picks the active row or applies the typed number, Escape closes and returns focus to the trigger.
- Invalid input sets aria-invalid and announces the message through role=alert. The field is 16px on touch so phones don't zoom the page.
