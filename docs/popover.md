# Popover

Grows out of its trigger along a seamless arrow, flips at edges, opens on hover.

```bash
npx shadcn@latest add weareparagon/baseford-ui/popover
```

Source: [components/ui/popover.tsx](../components/ui/popover.tsx)

## Usage

```tsx
import { Popover, PopoverContent, PopoverHeader, PopoverTrigger } from "@/components/ui/popover";

<Popover>
  <PopoverTrigger>Share</PopoverTrigger>
  <PopoverContent align="end">
    <PopoverHeader title="Share Row F power draw" description="People you invite get an email with a link to this view." />
    <InviteForm />
  </PopoverContent>
</Popover>

// Glanceable status: opens after a pause on hover, still opens on click and tap.
<Popover>
  <PopoverTrigger variant="ghost" size="sm" openOnHover delay={250}>Synced</PopoverTrigger>
  <PopoverContent size="sm">…</PopoverContent>
</Popover>
```

## Props

### Popover

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultOpen` | `boolean` | `false` | Open on first render, uncontrolled. |
| `open` | `boolean` |  | Controlled open state. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called on every open and close, with the reason (trigger-press, outside-press, escape-key…). |
| `modal` | `boolean \| "trap-focus"` | `false` | Lock page scroll and outside pointer events, or only trap focus. |

### PopoverTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"secondary" \| "ghost" \| "bare"` | `"secondary"` | Bordered button, chromeless button, or no chrome at all for triggers you style yourself. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `openOnHover` | `boolean` | `false` | Also open when the pointer rests on the trigger. Click, tap and Enter still work. |
| `delay` | `number` | `300` | Milliseconds of hover before it opens. Requires openOnHover. |
| `closeDelay` | `number` | `0` | Milliseconds before a hover-opened popover closes after the pointer leaves. |
| `render` | `ReactElement \| (props, state) => ReactElement` |  | Put the trigger behavior on your own element. |

### PopoverContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Preferred side. Flips to the opposite side when there isn't room. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Alignment along the trigger. |
| `sideOffset` | `number` | `10 with arrow, 6 without` | Gap between trigger and popup in px. |
| `alignOffset` | `number` | `0` | Shift along the alignment axis in px. |
| `collisionPadding` | `number` | `8` | Distance kept from the viewport edge before flipping or shifting. |
| `arrow` | `boolean` | `true` | Draw the arrow pointing at the trigger. |
| `size` | `"auto" \| "sm" \| "md" \| "lg"` | `"md"` | 256, 320 or 384px wide, or fit the content. Never wider than the viewport allows. |
| `initialFocus` | `RefObject \| boolean \| (type) => …` |  | Element to focus on open. Defaults to the first tabbable element. |
| `finalFocus` | `RefObject \| boolean \| (type) => …` |  | Element to focus on close. Defaults to the trigger. |
| `container` | `HTMLElement \| RefObject` | `document.body` | Where to portal the popup. |

### PopoverHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | Labels the popup for assistive tech. Long titles wrap, they don't truncate. |
| `description` | `ReactNode` |  | One supporting line, linked as the popup's description. |
| `closable` | `boolean` | `true` | Show the close button in the top-right corner. |
| `closeLabel` | `string` | `"Close"` | Accessible name of the close button. |

### PopoverClose

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Close"` | Accessible name when icon-only. Pass children to render your own button content instead. |

### PopoverTitle / PopoverDescription / PopoverFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Parts for custom layouts. The footer is a hairline-separated strip flush with the popup's bottom edge. |

## Behavior

- Collision handling flips the popup to the opposite side and shifts it along the edge; the arrow, the entrance direction and the transform origin all follow the resolved side.
- The popup is capped at the available width, so a 320px form on a 350px screen shifts inside the viewport instead of overflowing it.
- A hover-opened popover stays open while the pointer travels into it, so interactive content (a Sync now button) is reachable.
- The trigger holds its pressed look for as long as its popover is open, so it's always clear which control owns the panel.

## Motion

- Enters in 200ms on the expo ease-out: scale from 0.96 at the arrow's tip, 4px of travel away from the trigger, and a 2px blur that clears.
- Exits in 150ms with opacity and a 0.98 scale, no travel. Escape and other keyboard dismissals close on the same frame.
- CSS transitions on Base UI's starting and ending styles, so closing mid-open reverses from where it is. Reduced motion keeps only the opacity fade.

## Accessibility

- The trigger carries aria-expanded and aria-controls; the popup is a dialog labeled by its title and described by its description.
- Focus moves to the first field (or initialFocus) on open and returns to the trigger on close. Escape closes the top-most popover only.
- The close button is on by default so touch and screen reader users always have an explicit way out, with a 44px hit area on touch.
