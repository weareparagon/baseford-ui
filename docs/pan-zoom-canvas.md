# Pan Zoom Canvas

An infinite dot-grid canvas that pans, pinches and zooms to the cursor.

```bash
npx shadcn@latest add weareparagon/baseford-ui/pan-zoom-canvas
```

Source: [components/ui/pan-zoom-canvas.tsx](../components/ui/pan-zoom-canvas.tsx)

## Usage

```tsx
import { CanvasItem, PanZoomCanvas } from "@/components/ui/pan-zoom-canvas";

<PanZoomCanvas aria-label="Treatment train canvas" defaultView="fit" height={480}>
  {steps.map((s) => (
    <CanvasItem key={s.id} x={s.x} y={s.y}>
      <StepCard step={s} />
    </CanvasItem>
  ))}
</PanZoomCanvas>
```

## Props

### PanZoomCanvas

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | The world. Place things with CanvasItem at world coordinates. |
| `view` | `{ x: number; y: number; scale: number }` |  | The view, controlled. x and y are the screen position of the world origin. |
| `defaultView` | `CanvasView \| "fit"` | `{ x: 0, y: 0, scale: 1 }` | A starting view, or "fit" to frame the content on mount (it stays hidden for that first frame). |
| `onViewChange` | `(view: CanvasView) => void` |  | Called at most once per frame while the view changes. |
| `minScale` | `number` | `0.1` | Furthest zoom out. |
| `maxScale` | `number` | `4` | Closest zoom in. |
| `wheel` | `"auto" \| "zoom" \| "pan"` | `"auto"` | What a plain scroll does. Auto zooms for a notched mouse wheel and pans for a trackpad. Pinch and ⌘/Ctrl + scroll always zoom. |
| `grid` | `boolean` | `true` | The dot grid. |
| `gridSize` | `number` | `24` | World units between dots. |
| `controls` | `boolean` | `true` | Zoom out, percentage (resets to 100%), zoom in and fit, in the bottom left corner. |
| `fitPadding` | `number` | `48` | Space in px around the content when fitting. |
| `height` | `number \| string` | `420` | Height of the viewport. "100%" fills a sized parent. |

### CanvasItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `x` (required) | `number` |  | World x of the item's top left corner. |
| `y` (required) | `number` |  | World y of the item's top left corner. |

### usePanZoom

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `zoomIn / zoomOut` | `() => void` |  | Step by 1.25× around the center, easing. |
| `reset` | `() => void` |  | Back to 100% around the center. |
| `fit` | `(animated?: boolean) => void` |  | Frame all content. |
| `zoomTo` | `(scale, focal?, animated?) => void` |  | Any scale, pinned at a point in viewport px. |
| `panBy` | `(dx, dy, animated?) => void` |  | Move the view in screen px. |
| `scale` | `number` |  | The current scale, rounded to whole percent. |

## Behavior

- Drag the background to pan, or hold Space (or the middle button) to pan from anywhere, including over items. A mouse press on an item is left to the item; a finger on one pans once it moves 4px, and that press never lands as a click.
- Two fingers pinch around their midpoint and pan with it; lift one and the other carries on panning. Zooms clamp to minScale and maxScale, and the controls disable at the limits.
- Fit measures the painted content, so it frames whatever the children render without being told their sizes.
- Tabbing to an item outside the view pans it into view. Space is only captured while the pointer is over the canvas or the canvas itself has focus; a focused control inside it keeps Space for itself.

## Motion

- Pans and pinches follow the input 1:1. A flicked pan coasts with an exponential decay (280ms time constant), like a scroll view.
- Buttons, keys and wheel notches ease in 240ms on the expo ease-out, interpolating scale in log space with the point under the cursor pinned the whole way. Fit takes 400ms.
- The grid is two dot lattices; the finer one fades out as it gets dense and a coarser one takes over, so it never strobes or turns to noise. The percentage rolls on steps and tracks pinches without animating.
- Reduced motion jumps straight to each new view and drops the coast.

## Accessibility

- The viewport is a focusable region with a canvas role description and a described keyboard map: + and − zoom, 0 resets, 1 fits, arrows pan (Shift for 200px).
- Zoom changes from buttons and keys are announced in a polite live region. The controls are a labeled toolbar with tooltips showing each key.
- Control buttons draw at 28px and grow their hit area to 44px on touch.
