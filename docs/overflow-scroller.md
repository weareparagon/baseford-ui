# Overflow Scroller

A horizontal row whose edge fades and arrows appear only where content hides.

```bash
npx shadcn@latest add weareparagon/baseford-ui/overflow-scroller
```

Source: [components/ui/overflow-scroller.tsx](../components/ui/overflow-scroller.tsx)

## Usage

```tsx
import { OverflowScroller } from "@/components/ui/overflow-scroller";

<OverflowScroller label="Filter documents" size="sm">
  {filters.map((f) => (
    <Chip key={f.id} aria-pressed={f.id === active} onClick={() => setActive(f.id)}>
      {f.label}
    </Chip>
  ))}
</OverflowScroller>
```

## Props

### OverflowScroller

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The items. Each direct child is one item for paging and reveal. |
| `label` | `string` |  | Names the row (role group) for screen readers, e.g. “Filter files”. |
| `fade` | `number` | `56` | Width of each edge fade in px. The arrows sit in its clear first half. |
| `controls` | `"arrows" \| "none"` | `"arrows"` | Arrow buttons for mice. Hidden on touch screens either way, where the row swipes. |
| `size` | `"sm" \| "md"` | `"md"` | 24px arrows for chip rows, 28px for card rows. |
| `revealActive` | `boolean` | `true` | On mount, center the item marked aria-pressed, aria-selected, aria-current or data-active, instantly. |
| `trackClassName` | `string` |  | Classes for the inner row: gap, alignment, stretch. |

### useScrollEdges

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ref` (required) | `RefObject<HTMLElement \| null>` |  | A horizontal scroller. Returns { start, end }: whether content hides past each edge. Updates on scroll, resize and content changes. |

## Behavior

- Arrows page to an item boundary: the first item cut off at the far edge becomes the first fully visible one, so nothing is skipped and no chip starts a page sliced in half. An item wider than the row falls back to 80% of a page.
- Pressing an item that sits half under a fade glides it clear; tabbing to one scrolls it clear instantly, because scroll-padding matches the fade.
- Arrows and fades react to content changes as well as scrolling: filter the row down until it fits and both disappear on their own.
- Pressing an arrow again mid-glide pages on from where the glide is heading, and any wheel, touch or press on the row takes over from it.

## Motion

- Each fade’s width follows the distance to its end, from 0 to the full fade, so the first pixel of scroll starts a 1px fade instead of popping a 56px one.
- Arrows enter from 4px towards their edge with a scale from 0.9 and a fade, 200ms on the expo ease-out; the chevron nudges 1px on hover and the button presses to 0.92.
- Paging glides on a spring (stiffness 300, damping 32). Reduced motion jumps to the new offset; the fades still track the position.

## Accessibility

- A group labeled by label. Items keep their own semantics (aria-pressed chips, links) and their own tab order.
- Arrows are out of the tab order and hidden from assistive tech while inactive: keyboard users move through the items, and focus brings each into view.
- The scrollbar is hidden, so the fades carry the “there is more” cue; the row still scrolls with trackpads, shift-wheel, touch and focus.
