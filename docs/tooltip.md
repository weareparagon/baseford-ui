# Tooltip

Waits once, then answers neighbors instantly, or glides one tooltip along a toolbar.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tooltip
```

Source: [components/ui/tooltip.tsx](../components/ui/tooltip.tsx)

## Usage

```tsx
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip";

<TooltipProvider>
  <Tooltip content="Copy spacecraft ID" shortcut={["mod", "shift", "C"]}>
    <button aria-label="Copy spacecraft ID"><LinkIcon /></button>
  </Tooltip>
</TooltipProvider>

// One tooltip that slides between the buttons of a toolbar.
<TooltipGroup>
  <TooltipGroupTrigger content="Bold" shortcut={["mod", "B"]}>
    <Toolbar.Button aria-label="Bold"><BoldIcon /></Toolbar.Button>
  </TooltipGroupTrigger>
</TooltipGroup>
```

## Props

### Tooltip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` (required) | `ReactNode` |  | What the tooltip says. One short line; nothing essential, since touch users never see it. |
| `children` (required) | `ReactElement` |  | The trigger. A single element that takes a ref, usually a button. Icon-only triggers still need their own aria-label. |
| `shortcut` | `string[]` |  | Keys shown as chips after the label and set as aria-keyshortcuts on the trigger. "mod" renders ⌘ on Apple devices and Ctrl elsewhere. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Preferred side. Flips when there is no room. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Alignment along the side. |
| `sideOffset` | `number` | `8 (10 with arrow)` | Gap from the trigger in px. |
| `arrow` | `boolean` | `false` | Draw a small arrow pointing at the trigger. |
| `delay` | `number` |  | Overrides the provider's delay for this trigger, in ms. |
| `closeDelay` | `number` |  | Milliseconds the tooltip lingers after the pointer leaves. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open, details) => void` |  | Controlled or uncontrolled open state. |
| `disabled` | `boolean` | `false` | Stops the tooltip from opening without touching the trigger. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the tooltip. Defaults to document.body. |
| `className` | `string` |  | Class for the tooltip surface. |

### TooltipProvider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `number` | `500` | How long the first tooltip waits on hover, in ms. |
| `closeDelay` | `number` | `0` | How long a tooltip lingers after the pointer leaves, in ms. |
| `timeout` | `number` | `400` | Neighbors hovered within this many ms of a tooltip closing open instantly. |

### TooltipGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Side of the shared tooltip. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Alignment of the shared tooltip. |
| `sideOffset` | `number` | `8` | Gap from the trigger in px. |
| `delay` | `number` | `500` | Wait before the first open. After that it follows the pointer. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the tooltip. |
| `className` | `string` |  | Class for the shared tooltip surface. |

### TooltipGroupTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` (required) | `ReactNode` |  | The label shown while this trigger owns the tooltip. |
| `shortcut` | `string[]` |  | Keys shown after the label, also set as aria-keyshortcuts. |
| `children` (required) | `ReactElement` |  | The control, often a Toolbar.Button. |

### TooltipRoot / TooltipTrigger / TooltipContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `TooltipTrigger.shortcut` | `string[]` |  | Mirrored onto the trigger as aria-keyshortcuts. |
| `TooltipContent.shortcut` | `string[]` |  | Key chips after the content. |
| `TooltipContent.side / align / sideOffset / arrow` | `as Tooltip` |  | The compound parts, for triggers you compose with render. |

### TooltipShortcut

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keys` (required) | `string[]` |  | Renders platform-aware key chips on their own, for menus and hints. |

## Behavior

- Inside a provider the first tooltip waits 500ms; any neighbor hovered within 400ms of it closing opens on contact with no animation, so scanning a row of icons never stutters.
- TooltipGroup shares one tooltip across a toolbar: it slides to the next button and resizes to the new label instead of closing and reopening, and the old label is pinned to its own width so text never reflows mid-resize.
- Long labels wrap at 18rem (or the space available) and keep the shortcut chips on the same row.
- Touch devices never open tooltips, so labels belong on the trigger too; the shortcut is exposed there through aria-keyshortcuts.

## Motion

- First open grows from the trigger edge: scale 0.96 to 1, 2px travel toward the trigger, 150ms ease-out-expo. Closing is a 100ms fade.
- In a group the tooltip travels between triggers over 220ms on ease-out-quart and resizes with it; the new label slides 8px in from the direction the pointer came from with a 2px blur that clears.
- Keyboard hand-offs and warm neighbors render instantly. Reduced motion drops scale, travel and blur; the tooltip simply appears.

## Accessibility

- Opens on hover and on keyboard focus, closes on Escape, blur or press. It is a visual label only: icon-only triggers carry an aria-label that matches it.
- Shortcuts are mirrored as aria-keyshortcuts ("Meta+Shift+C") so screen readers announce them without the tooltip.
- Group triggers compose with Toolbar.Button, keeping the toolbar's single tab stop and arrow-key roving.
