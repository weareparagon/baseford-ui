# Scroll Shadow

Shades only the edges with more to scroll, tied to the scroll itself.

```bash
npx shadcn@latest add weareparagon/baseford-ui/scroll-shadow
```

Source: [components/ui/scroll-shadow.tsx](../components/ui/scroll-shadow.tsx)

## Usage

```tsx
import { ScrollShadow } from "@/components/ui/scroll-shadow";

<ScrollShadow label="Crew" className="h-64">
  <ul>…</ul>
</ScrollShadow>

// A chip row that fades out at whichever end has more
<ScrollShadow orientation="horizontal" variant="fade" scrollbar={false}>
  <div className="flex w-max gap-1.5">…</div>
</ScrollShadow>
```

## Props

### ScrollShadow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `"vertical" \| "horizontal" \| "both"` | `"vertical"` | Which way it scrolls, and so which edges can shade. |
| `variant` | `"shadow" \| "fade"` | `"shadow"` | A hairline and a soft shade over the content, or a mask that fades the content itself (works on any background, including images). |
| `size` | `number` | `20` | Depth of the shade or fade in px, and the scroll distance over which it arrives. |
| `scrollbar` | `boolean` | `true` | A thin overlay scrollbar that shows while hovering or scrolling and thickens under the pointer. |
| `label` | `string` |  | Names the scroll region (role=region) for assistive tech. Set it whenever the region can take focus. |
| `viewportRef` | `Ref<HTMLDivElement>` |  | The scrolling element, for scrollTo and scroll listeners. |
| `viewportClassName` | `string` |  | Classes for the scrolling element, e.g. padding or scroll-snap. |

## Behavior

- Where the browser has scroll-driven animations, each edge is tied to the scroll position with pure CSS: the top shade grows over the first 20px of scroll and the bottom one recedes over the last 20px. It works before hydration and costs no script.
- Elsewhere the scroll area's overflow attributes switch each edge on or off with a 180ms fade, and the fade variant reads the exact distance from each edge, so it is still proportional.
- Content that doesn't overflow shows no edges at all. Filter a list down to one row and the shading goes with it.
- Vertical-only content takes the viewport's width, so long names and emails truncate instead of scrolling sideways. Shade color follows --scroll-shadow-color (the page color by default).

## Motion

- There is no timed animation on scroll: the edge is a function of position, so it can never lag or overshoot the hand.
- The scrollbar fades in over 200ms on hover and appears within 75ms of scrolling; the thumb widens from 4 to 6px under the pointer.
- Reduced motion keeps the edges tracking the scroll, since they describe where the content is rather than decorate it.

## Accessibility

- A native scroll container underneath, so wheel, touch, keyboard and find-in-page all work as they would anyway.
- When it overflows, the viewport joins the tab order so keyboard users can scroll it with the arrow keys, and shows a hairline focus ring. Give it a label.
- Edges and the scrollbar are decorative and hidden from assistive tech.
