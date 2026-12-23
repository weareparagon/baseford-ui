# Dropdown Menu

Grows from its trigger, with one highlight that glides after the pointer.

```bash
npx shadcn@latest add weareparagon/baseford-ui/dropdown-menu
```

Source: [components/ui/dropdown-menu.tsx](../components/ui/dropdown-menu.tsx)

## Usage

```tsx
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

<DropdownMenu>
  <DropdownMenuTrigger iconOnly variant="ghost" aria-label="Actions for 4127-op10-vmc03-rev-c.nc">
    <MoreH />
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem icon={<Copy />} shortcut="⌘D" onClick={duplicate}>Duplicate</DropdownMenuItem>
    <DropdownMenuItem icon={<Download />} onClick={sendToMachine}>Send to machine</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="danger" icon={<Trash />} onClick={remove}>Delete</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

## Props

### DropdownMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. Use with onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called when the menu opens or closes, with the reason. |
| `modal` | `boolean` | `true` | Locks page scroll and blocks outside pointer events while open. |
| `disabled` | `boolean` | `false` | Ignores all interaction with the trigger. |

### DropdownMenuTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"secondary" \| "ghost"` | `"secondary"` | Bordered surface, or no chrome until hover. Both hold their hover look while open. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `iconOnly` | `boolean` | `false` | Square button. Its hit area grows to 44px on touch. Needs an aria-label. |
| `chevron` | `boolean` | `false` | A chevron after the label that turns over while the menu is open. |
| `render` | `ReactElement \| (props, state) => ReactElement` |  | Put the trigger behavior on your own button instead. |

### DropdownMenuContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | `"bottom"` | Preferred side. Flips when there is no room. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Alignment against the trigger. |
| `sideOffset` | `number` | `6` | Gap to the trigger in pixels. |
| `alignOffset` | `number` | `0` | Shift along the aligned edge. |
| `collisionPadding` | `number` | `8` | Space kept from the viewport edge. |
| `anchor` | `Element \| RefObject<Element>` |  | Position against this element instead of the trigger. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where the menu is portaled. Defaults to the body. |

### DropdownMenuItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` |  | A 16px icon before the label. Labels in rows without one indent to match. |
| `shortcut` | `string` |  | Keys as glyphs, "⇧⌘C". Shown right-aligned and exposed as aria-keyshortcuts. Display only. |
| `description` | `ReactNode` |  | A quieter second line, clamped to two lines. |
| `variant` | `"default" \| "danger"` | `"default"` | Danger text; the highlight turns danger when it lands here. |
| `onClick` | `(event) => void` |  | Runs the action. The menu closes afterwards unless closeOnClick is false. |
| `closeOnClick` | `boolean` | `true` | Keep the menu open after this row is chosen. |
| `disabled` | `boolean` | `false` | Dimmed and cannot be chosen; still announced as unavailable. |
| `label` | `string` |  | Text used for typeahead when children are not a plain string. |

### DropdownMenuCheckboxItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  | Controlled state. Use with onCheckedChange. |
| `defaultChecked` | `boolean` | `false` | Initial state when uncontrolled. |
| `onCheckedChange` | `(checked: boolean) => void` |  | Called on toggle. The menu stays open. |
| `shortcut` | `string` |  | Keys shown at the end of the row. |
| `description` | `ReactNode` |  | A quieter second line. |

### DropdownMenuRadioGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `any` |  | Controlled selected value. Use with onValueChange. |
| `defaultValue` | `any` |  | Initial value when uncontrolled. |
| `onValueChange` | `(value: any) => void` |  | Called when a different item is chosen. |

### DropdownMenuRadioItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `any` |  | The value this row selects. |
| `closeOnClick` | `boolean` | `false` | Close the menu once chosen. Off by default so the dot can be seen moving. |
| `shortcut` | `string` |  | Keys shown at the end of the row. |

### DropdownMenuSubTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` |  | A 16px icon before the label. |
| `delay` | `number` | `100` | Milliseconds of hover before the submenu opens. |
| `disabled` | `boolean` | `false` | Dimmed and never opens. |

### DropdownMenuSubContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sideOffset` | `number` | `6` | Gap from the row that opened it. |
| `alignOffset` | `number` | `-5` | Lines the first row up with the row that opened it. |

### DropdownMenuLabel · Separator · Group · LinkItem · Shortcut · Popup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `DropdownMenuLabel` | `Menu.GroupLabel props` |  | Mono uppercase heading, announced with its group. |
| `DropdownMenuLinkItem` | `Menu.LinkItem props + icon, shortcut` |  | A row that navigates with a real anchor. |
| `DropdownMenuShortcut` | `{ keys: string }` |  | The key column on its own, for custom rows. |
| `DropdownMenuPopup` | `Menu.Popup props` |  | The styled surface with the gliding highlight, for use inside another positioner. |

## Behavior

- Once any row has an icon, checkbox or radio indicator, every label in that menu indents to the same column, so mixed menus line up with no inset prop. Rows grow from 32px to 40px on touch.
- Shortcuts split into a key column and a modifier stack, so ⌘S and ⇧⌘S align on the S the way native menus do. They are display only (wire the keys yourself) and hide on touch screens.
- Checkbox and radio rows keep the menu open, so the tick drawing and the dot moving are seen as confirmation. Radio rows can opt into closeOnClick.
- Long labels truncate and descriptions clamp to two lines; the menu never grows past 20rem or the space left on screen, and scrolls inside itself when it runs out of height.

## Motion

- The popup grows from the trigger edge (Base UI's transform origin): scale 0.96 and a 4px drift toward its side, 180ms on the expo ease-out; it leaves at 0.98 in 120ms.
- One highlight serves the whole list, sprung after the pointer (stiffness 650, damping 45). It fades in where it first lands instead of sweeping from the top, and darkens on press.
- Opening or closing from the keyboard, and arrow-key movement, render on the same frame. The tick draws in 280ms and undraws in 120ms; the radio dot glides between rows on the snappy spring.
- Reduced motion drops scale, drift and the glide: the highlight jumps and surfaces only fade.

## Accessibility

- Base UI Menu: role menu with menuitem, menuitemcheckbox and menuitemradio rows, roving focus and typeahead on each row's text.
- Enter, Space or ArrowDown opens on the first row; arrows move and wrap, Right and Left enter and leave submenus, Escape closes and returns focus to the trigger.
- Shortcuts are hidden from the name and exposed as aria-keyshortcuts instead. Group labels name their groups. Icon-only triggers need an aria-label that names the object.
