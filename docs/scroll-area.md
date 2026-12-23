# Scroll Area

Native scrolling with thin overlay bars and edges that fade in as you scroll.

```bash
npx shadcn@latest add weareparagon/baseford-ui/scroll-area
```

Source: [components/ui/scroll-area.tsx](../components/ui/scroll-area.tsx)

## Usage

```tsx
import { ScrollArea } from "@/components/ui/scroll-area";

<ScrollArea className="h-64">
  <ul aria-label="Hall 2 log">…</ul>
</ScrollArea>

// Both axes, with a sticky header and first column that shouldn't fade.
<ScrollArea axis="both" fade={["bottom", "right"]} className="h-64">
  <table>…</table>
</ScrollArea>
```

## Props

### ScrollArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The content that scrolls. |
| `axis` | `"vertical" \| "horizontal" \| "both"` | `"vertical"` | Which scrollbars to draw. Bars only appear when that axis actually overflows. |
| `fade` | `boolean \| ("top" \| "bottom" \| "left" \| "right")[]` | `true` | Fade the edges where there's more to see, or only the edges you list. |
| `className` | `string` |  | Classes for the outer box. Give it a height or max-height here. |
| `viewportClassName` | `string` |  | Classes for the scrolling element. |
| `contentClassName` | `string` |  | Classes for the content wrapper, usually padding. |
| `aria-label` | `string` |  | Makes the viewport a named region, for content a list or table can't name itself. |
| `overflowEdgeThreshold` | `number \| { xStart, xEnd, yStart, yEnd }` | `0` | Pixels of travel before an edge counts as overflowing (sets the data-overflow-* attributes). |

### ScrollBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | For composing your own area from the Base UI parts with the same bar. |

## Behavior

- The viewport is a real scroll container, so wheel, trackpad momentum, touch, keyboard and find-in-page all behave natively; only the scrollbars are drawn.
- Each fade grows over the first 24px of travel from Base UI's measured edge distances, so it never pops on and is absent at the edge you're already at.
- Scrolling is contained: reaching the end of the area doesn't start scrolling the page.
- Hidden scrollbars ignore the pointer, so they never block clicks on content underneath them.

## Motion

- Bars appear in 100ms the moment the pointer enters or scrolling starts. Once scrolling stops (Base UI waits 500ms) or the pointer leaves, they hold 150ms and fade over 300ms.
- The thumb thickens from 4px to 6px under the pointer in 150ms and darkens while dragged. Its length follows the scroll position with no transition, so it never lags.
- Reduced motion turns the fades into instant show and hide; the edge fades are static gradients and stay.

## Accessibility

- The viewport takes focus when it overflows, so arrows, Page Up/Down, Home and End scroll it; the focus ring draws just inside the area.
- Pass aria-label to make the viewport a named region; a list or table inside should carry its own label.
- The thumb has an invisible grip wider than it draws, so a 4px bar is still easy to catch.
