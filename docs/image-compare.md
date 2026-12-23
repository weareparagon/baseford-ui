# Image Compare

A before-and-after divider that follows a drag and springs to a click.

```bash
npx shadcn@latest add weareparagon/baseford-ui/image-compare
```

Source: [components/ui/image-compare.tsx](../components/ui/image-compare.tsx)

## Usage

```tsx
import { ImageCompare } from "@/components/ui/image-compare";

<ImageCompare
  beforeLabel="Original"
  afterLabel="Enhanced"
  before={<img src="/survey/sub-14-0412-raw.jpg" alt="Survey frame as captured" />}
  after={<img src="/survey/sub-14-0412-enhanced.jpg" alt="Survey frame after contrast enhancement" />}
/>
```

## Props

### ImageCompare

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `before` (required) | `ReactNode` |  | Usually an img; it's sized to cover the frame. Left, or top when vertical. |
| `after` (required) | `ReactNode` |  | The other image, with the same framing. Right, or bottom. |
| `beforeLabel / afterLabel` | `string` | `"Before" / "After"` | Corner labels. Each is clipped with its own image, so the divider cuts through it. |
| `value / defaultValue` | `number` | `50` | Where the divider sits, 0–100 from the left (or top). Controlled or uncontrolled. |
| `onValueChange` | `(value: number) => void` |  | Called as the divider moves. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Side by side, or top and bottom. |
| `aspectRatio` | `number \| string \| null` | `"3 / 2"` | Shape of the frame. Pass null to size it with className. |
| `disabled` | `boolean` | `false` | Locks the divider where it is. |
| `label` | `string` | `"Divider position"` | Accessible name of the divider. |

## Behavior

- Press anywhere on the photo and the divider travels there; keep holding and it follows the pointer 1:1. Double-click the handle to put it back in the middle.
- Touch keeps the page scrollable in the other axis (pan-y when side by side, pan-x when stacked), so the compare never traps a phone scroll.
- Images are laid out to cover the frame and can't be dragged out as ghosts; the frame keeps its shape before they load.

## Motion

- A click springs the divider on the snappy spring (520/38); a drag and the arrow keys move it directly, with no easing between pointer and line.
- The handle squashes to 0.92 while pressed and its chevrons part by 2px while dragging, so the grip visibly takes hold. Reduced motion drops the squash, the parting and the spring.

## Accessibility

- Built on the Base UI slider: a real range input with arrow keys (1%), Shift or Page keys (10%), Home and End.
- The value is read as “42% original, 58% graded” using your labels, and the handle shows a focus ring when reached by keyboard.
