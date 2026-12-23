# Media Scrubber

Seek bar with chapters, buffered ranges and a time tip that tracks the pointer.

```bash
npx shadcn@latest add weareparagon/baseford-ui/media-scrubber
```

Source: [components/ui/media-scrubber.tsx](../components/ui/media-scrubber.tsx)

## Usage

```tsx
import { MediaScrubber } from "@/components/ui/media-scrubber";

<MediaScrubber
  value={currentTime}
  duration={video.duration}
  buffered={video.buffered.length ? video.buffered.end(0) : 0}
  onValueCommitted={(t) => (video.currentTime = t)}
  chapters={[
    { start: 0, title: "Open items" },
    { start: 48, title: "VMC-06 spindle load" },
  ]}
/>
```

## Props

### MediaScrubber

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Current time in seconds, mirrored from the media element. |
| `defaultValue` | `number` | `0` | Uncontrolled starting time. |
| `duration` (required) | `number` |  | Length in seconds. 0, NaN or Infinity (metadata still loading) disables the bar. |
| `onValueChange` | `(time: number) => void` |  | Fires live while scrubbing and on each key press. Good for previewing a frame. |
| `onValueCommitted` | `(time: number) => void` |  | Fires on release, track click or key press. Seek here. |
| `buffered` | `number \| Array<[number, number]>` |  | Buffered end, or the ranges from media.buffered. |
| `chapters` | `{ start: number; title: string }[]` |  | Splits the bar into segments with 2px gaps; titles show in the tip and are spoken. |
| `keyStep` | `number` | `5` | Seconds per arrow key. |
| `largeKeyStep` | `number` | `10` | Seconds per Shift+Arrow or Page Up/Down. |
| `disabled` | `boolean` | `false` | Dims the bar and ignores input. |
| `aria-label` | `string` | `"Seek"` | Accessible name for the thumb. |

### formatTime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `seconds` (required) | `number` |  | Returns 1:23 or 1:02:05. Locale-free, so it renders the same on server and client. |
| `pad` | `boolean` | `false` | Always include hours, for aligning with a duration over an hour. |

## Behavior

- While dragging, the thumb shows the scrub position and ignores the time the parent keeps pushing in, so a playing video never yanks it back mid-drag. The seek happens once, on release.
- Chapters sit at their true positions with the gap cut from their edges, so the fill, the thumb and the pointer always agree to the pixel.
- The tip follows the pointer 1:1 and clamps inside the bar's edges; long chapter titles truncate in the tip, never the time.
- Arrows move 5s, Shift or Page 10s, and 0–9 jump to that tenth of the way, as players do. The primitive's own step is bypassed so keys never snap to it.

## Motion

- At rest the bar is 3px with no thumb. Hover swells it to about 4px and the chapter under the pointer to 6px (scaleY, 150ms ease-out-quart), and the thumb scales in from 0.
- Holding the thumb grows it to 1.25×. The tip fades and rises 2px from 0.96 in 150ms on the expo ease-out, and leaves in 100ms.
- Reduced motion keeps the swell and tip as instant state changes, with no scaling transitions.

## Accessibility

- Base UI slider: a real range input named "Seek" with aria-valuetext like "2 minutes 11 seconds of 12 minutes 4 seconds, Connecting a repository".
- Keyboard shows the tip over the thumb; using keys after a pointer press brings the focus ring back.
- On touch the thumb is always visible and the hit area grows to 44px; the tip rides above the thumb while dragging.
