# Sheet

Side panel on the drawer curve that swipes away and resizes with give.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sheet
```

Source: [components/ui/sheet.tsx](../components/ui/sheet.tsx)

## Usage

```tsx
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle,
  SheetDescription, SheetBody, SheetFooter, SheetClose,
} from "@/components/ui/sheet";

<Sheet>
  <SheetTrigger render={<Button />}>Open work order</SheetTrigger>
  <SheetContent resizable defaultWidth={400}>
    <SheetHeader>
      <SheetTitle>Hydraulic pump, no. 2 system</SheetTitle>
      <SheetDescription>Tail 4-0127 · opened by R. Okafor</SheetDescription>
    </SheetHeader>
    <SheetBody>…</SheetBody>
    <SheetFooter>
      <SheetClose>Close</SheetClose>
    </SheetFooter>
  </SheetContent>
</Sheet>
```

## Props

### Sheet

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"right" \| "left"` | `"right"` | The edge it slides from; swiping toward that edge dismisses it. |
| `open` | `boolean` |  | Controlled open state. Pair with onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called with the reason, including swipe. |
| `modal` | `boolean \| "trap-focus"` | `true` | Use "trap-focus" inside a container so the page keeps scrolling, or false for an inspector. |

### SheetContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `resizable` | `boolean` | `false` | A grip on the inner edge. Drag, arrow keys, Home/End; double-click or Enter resets. |
| `width` | `number` |  | Controlled width in px. Pair with onWidthChange to remember it. |
| `defaultWidth` | `number` | `400` | Starting width, and where a reset returns to. |
| `onWidthChange` | `(width: number) => void` |  | Called as the width changes. |
| `minWidth` | `number` | `320` | Lower limit for resizing. |
| `maxWidth` | `number` | `720` | Upper limit, further capped by the room available. |
| `backdrop` | `boolean` | `true` | Dim what's behind. Turn off for non-modal inspectors. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Portal target; the panel and backdrop become absolute to it. |

### SheetHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `showCloseButton` | `boolean` | `true` | The × at the end of the header. |
| `closeLabel` | `string` | `"Close"` | Accessible name of the ×. |

### SheetTitle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | An h2 that names the panel. |

### SheetDescription

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Linked as the panel's description. |

### SheetBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The scrolling region. Text selects here instead of starting a swipe. |

### SheetFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Actions, right-aligned; split evenly on phones. |

### SheetClose

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "ghost"` | `"secondary"` | A button that closes the sheet. |

## Behavior

- It floats 8px in from the edges with a 16px radius, so it reads as a layer over the page rather than a wall.
- Swipe (or mouse-drag the header) toward its edge to dismiss: it follows 1:1, the backdrop lightens with it, and a release past the threshold or with speed closes it.
- Resizing gives 30% past either limit and eases back on release. The limit also respects the room available, so it never covers the whole container.
- The body scrolls on its own with overscroll contained; hairlines mark the edges only while content is hidden past them.

## Motion

- Slides in over 320ms on the drawer curve (0.32, 0.72, 0, 1); leaves in 240ms, scaled down by swipe speed so a flick exits faster.
- The backdrop fades 300ms in, 200ms out, and tracks swipe progress in between. Width changes from the keyboard or a reset glide over the same 320ms; a pointer drag is 1:1.
- The resize grip fades in on hover or focus and stretches 25% while held.
- Reduced motion: slide and fades become instant; swiping and resizing still follow the pointer.

## Accessibility

- role=dialog with the title and description linked; focus is trapped and returns to the row or button that opened it. Escape closes.
- The grip is a focusable separator with aria-valuenow/min/max, labeled “Resize panel”, and sits last in the tab order.
- Every gesture has a button: the × and the footer close it, the keyboard resizes it.
