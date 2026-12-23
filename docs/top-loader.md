# Top Loader

A thin page bar that trickles, finishes fast and fades; skips fast loads.

```bash
npx shadcn@latest add weareparagon/baseford-ui/top-loader
```

Source: [components/ui/top-loader.tsx](../components/ui/top-loader.tsx)

## Usage

```tsx
import { TopLoader, useTopLoader } from "@/components/ui/top-loader";

const loader = useTopLoader();

<TopLoader loading={loader.loading} error={loader.error} />

// Around any request. Overlapping calls keep one bar going until the last settles.
await loader.track(fetch("/api/halls/2/equipment"));

// Or by hand
loader.start();
loader.done(); // or loader.fail()
```

## Props

### TopLoader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` (required) | `boolean` |  | True while loading. Turning it false runs the bar to the end and fades it. |
| `error` | `boolean` | `false` | Finish in the danger color and hold it a little longer, for a load that failed. |
| `delay` | `number` | `120` | Milliseconds before the bar appears. Loads that finish sooner never show it. |
| `position` | `"fixed" \| "absolute"` | `"fixed"` | Pinned to the viewport's top edge, or to the top of the nearest positioned parent. |
| `label` | `string` | `"Loading page"` | Accessible name while it is visible. |

### useTopLoader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `start` | `() => void` |  | Count one more load in progress. Clears any previous error. |
| `done` | `() => void` |  | Count one load finished. The bar completes when the count reaches zero. |
| `fail` | `() => void` |  | Like done, but the bar finishes in the danger color. |
| `track` | `<T>(promise: Promise<T>) => Promise<T>` |  | start() now, then done() or fail() when the promise settles. Returns the same promise. |
| `loading / error` | `boolean` |  | Pass these straight to TopLoader. |

## Behavior

- Nothing shows for the first 120ms, so quick navigations don't flash a bar.
- The trickle covers a share of the remaining distance every 480ms, slowing towards 94% and never finishing on its own; it pauses while the tab is hidden.
- Starting again while the last bar is fading resets it to the left without animating backwards, then trickles from the start.
- The hook counts starts and finishes, so parallel requests share one bar that completes only when the last one settles.

## Motion

- Trickle steps ease over 600ms (ease-out-quart) so the bar creeps rather than jumps. On finish it runs to 100% in 200ms, holds 240ms (520ms on error), then fades over 300ms.
- The fill is a full-width bar slid left with transform, so every frame is composited and the leading edge stays crisp.
- Reduced motion drops the easing between steps; the bar still appears, advances and disappears so the information arrives.

## Accessibility

- A progressbar named "Loading page" with its current value while visible; aria-hidden when idle, so it isn't announced between loads.
- It doesn't take focus or intercept pointer events. Announce the result of a failed load in the page itself, as the demo's alert does.
