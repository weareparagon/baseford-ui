# Context Menu

Opens at the pointer on right-click, long-press or Shift+F10.

```bash
npx shadcn@latest add weareparagon/baseford-ui/context-menu
```

Source: [components/ui/context-menu.tsx](../components/ui/context-menu.tsx)

## Usage

```tsx
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

<ContextMenu>
  <ContextMenuTrigger tabIndex={0} className="rounded-lg data-popup-open:bg-hover">
    J-4127 · Manifold block
  </ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem icon={<Pause />} shortcut="⌘H" onClick={hold}>Hold job</ContextMenuItem>
    <ContextMenuItem icon={<Copy />} shortcut="⇧⌘C" onClick={copyId}>Copy job ID</ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem variant="danger" icon={<Trash />} onClick={removeFromQueue}>Remove from queue</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>
```

## Props

### ContextMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. Use with onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called when the menu opens or closes, with the reason. |
| `disabled` | `boolean` | `false` | Right-click falls through to the browser's own menu. |

### ContextMenuTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keyboard` | `boolean` | `true` | Shift+F10 or the Menu key opens the menu while the region itself has focus. Give it tabIndex={0}. |
| `render` | `ReactElement \| (props, state) => ReactElement` |  | Render the region as your own element, such as an li or a table row. |
| `className` | `string \| (state) => string` |  | Style the open state with data-popup-open to mark what the menu acts on. |

### ContextMenuContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `collisionPadding` | `number` | `8` | Space kept from the viewport edge when the menu flips. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where the menu is portaled. Defaults to the body. |

### ContextMenuItem · CheckboxItem · RadioGroup · RadioItem · Sub · SubTrigger · SubContent · Label · Separator · Group · Shortcut

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `—` | `Dropdown Menu parts` |  | Re-exported from Dropdown Menu under Context Menu names, with the same props: icon, shortcut, description, variant. |

## Behavior

- The same rows render in a context menu and a dropdown, so the actions can live behind a visible ⋯ button too. A context menu should never be the only way to reach them.
- Right-press, drag and release on a row chooses it in one gesture; a plain right-click leaves the menu open.
- Long-press opens after 500ms and cancels if the finger moves more than 10px, so scrolling a list never opens it by accident.
- Near the viewport edges the menu flips to the other side of the pointer instead of being cut off.

## Motion

- The menu grows out of the exact point that was pressed (scale 0.96, 180ms expo ease-out) with its corner tucked just under the pointer.
- On touch, the region sinks to 0.985 over the 500ms hold and springs back in 200ms as the menu opens, so a long-press is felt while it is registering.
- Rows share the dropdown's gliding highlight and drawn tick. Reduced motion keeps the fades and drops the sink, the growth and the glide.

## Accessibility

- Base UI ContextMenu with the Menu roles; arrows, typeahead, Right and Left for submenus, Escape closes and returns focus to the region.
- Shift+F10 and the Menu key open it from a focused region, placed just under its start, which native context menus support and most web ones forget.
- Describe the shortcut on the region with aria-describedby so screen reader users learn it exists.
