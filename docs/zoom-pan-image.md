# Zoom Pan Image

Pinch, wheel or double-click to zoom where you point, then throw it around.

```bash
npx shadcn@latest add weareparagon/baseford-ui/zoom-pan-image
```

Source: [components/ui/zoom-pan-image.tsx](../components/ui/zoom-pan-image.tsx)

## Usage

```tsx
import { ZoomPanImage } from "@/components/ui/zoom-pan-image";

<ZoomPanImage
  src="/plans/hall-2-floor.png"
  alt="Hall 2 floor plan, rows A to H, 1:100"
  width={4800}
  height={3200}
  aspectRatio="3 / 2"
/>
```

## Props

### ZoomPanImage

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` (required) | `string` |  | The image. Serve it larger than the viewer so zooming stays sharp. |
| `alt` (required) | `string` |  | Names the viewer for assistive tech. |
| `width / height` | `number` |  | Intrinsic size, so the image is fitted before it loads. Read on load otherwise. |
| `aspectRatio` | `number \| string \| null` | `"4 / 3"` | Shape of the viewer. Pass null and size it with className instead. |
| `min / max` | `number` | `1 / 4` | Scale limits. A pinch past them gives a little, then springs back. |
| `step` | `number` | `1.6` | Multiplier for the zoom buttons and the + and − keys. |
| `doubleTapScale` | `number` | `2.5` | Scale a double-click or double-tap zooms to, around the point pressed. |
| `wheel` | `"modifier" \| "always"` | `"modifier"` | Whether the plain wheel zooms, or scrolls the page and zooms only with ⌘/Ctrl or a trackpad pinch. |
| `controls` | `boolean` | `true` | Zoom out, the level (press to fit) and zoom in, bottom right. |
| `minimap` | `boolean` | `true` | An overview with the visible region, shown while zoomed in viewers 420px and wider. |
| `onScaleChange` | `(scale: number) => void` |  | Called as the scale changes, with the target of an animated change. |

### useZoomPan

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `UseZoomPanOptions` |  | min, max, step, doubleTapScale, wheel, disabled, onPinchStart, onScaleChange. |
| `returns` | `object` |  | viewportRef, contentRef, the x / y / scale motion values, zoom, zoomed, dragging, hint, zoomTo(scale, point?), zoomIn, zoomOut, reset, toggle and onKeyDown. At rest, single-pointer drags are left to the page or a parent. |

## Behavior

- Every zoom keeps the point under the cursor, fingers or double-click where it is; the content never leaves its edges, and when it's smaller than the viewer it stays centered.
- The plain wheel scrolls the page. Scrolling over the image shows “Hold ⌘ and scroll to zoom” for 1.5s instead of trapping the page; once zoomed, the wheel pans.
- At rest one finger scrolls the page and two pinch the image (touch-action pan-x pan-y); once zoomed every touch is the viewer's. Lifting one finger mid-pinch carries on as a pan with no jump.
- Buttons laid over the image keep their clicks: a press on the controls never starts a pan.

## Motion

- Button and double-click zooms run one progress value on the snappy spring (520/38), so scale and position stay locked to the anchor instead of drifting on three springs.
- Drags past an edge follow at a diminishing rate (0.55 rubber band) and a pinch past the limits eases off; release coasts on inertia (power 0.35, 260ms time constant) and bounces back to the bounds.
- The zoom level rolls with NumberFlow, and holds still mid-pinch. The minimap scales in from 0.95 over 200ms. Reduced motion lands zooms and releases instantly.

## Accessibility

- A focusable group with the alt text as its label and an aria-roledescription of “zoomable image”; its description lists the keys.
- + and − zoom, 0 fits, arrow keys pan while zoomed (Shift for bigger steps). Keyboard changes land instantly.
- A polite status announces the zoom level once a change settles. The controls are labeled buttons, disabled at the limits.
