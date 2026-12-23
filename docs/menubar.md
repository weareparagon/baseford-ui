# Menubar

File, Edit, View menus with one pill that slides between them.

```bash
npx shadcn@latest add weareparagon/baseford-ui/menubar
```

Source: [components/ui/menubar.tsx](../components/ui/menubar.tsx)

## Usage

```tsx
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "@/components/ui/menubar";

<Menubar aria-label="Shift 2 handover">
  <MenubarMenu>
    <MenubarTrigger>File</MenubarTrigger>
    <MenubarContent>
      <MenubarItem shortcut="⌘N" onClick={create}>New handover note</MenubarItem>
      <MenubarItem shortcut="⌘S" onClick={save}>Save</MenubarItem>
      <MenubarSeparator />
      <MenubarItem variant="danger" onClick={discard}>Discard draft</MenubarItem>
    </MenubarContent>
  </MenubarMenu>
  <MenubarMenu>
    <MenubarTrigger>Edit</MenubarTrigger>
    <MenubarContent>
      <MenubarItem shortcut="⌘Z" onClick={undo}>Undo</MenubarItem>
    </MenubarContent>
  </MenubarMenu>
</Menubar>
```

## Props

### Menubar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` |  | Names the bar, usually after the document or app it controls. |
| `modal` | `boolean` | `true` | Blocks outside pointer events while a menu is open. |
| `loopFocus` | `boolean` | `true` | Left and Right wrap from the last menu to the first. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | A vertical bar walks with Up and Down and opens menus to the side. |
| `disabled` | `boolean` | `false` | Disables every menu in the bar. |

### MenubarMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. Use with onOpenChange. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called when this menu opens or closes. |
| `disabled` | `boolean` | `false` | Dims this menu's trigger and skips it. |

### MenubarTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The menu's name, a single word: File, Edit, View. |
| `className` | `string \| (state) => string` |  | Merged last. The open trigger carries data-popup-open. |

### MenubarContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sideOffset` | `number` | `6` | Gap under the bar. |
| `alignOffset` | `number` | `-3` | Shifts the menu so its edge sits just outside the trigger's. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where the menu is portaled. Defaults to the body. |

### MenubarItem · CheckboxItem · RadioGroup · RadioItem · Sub · SubTrigger · SubContent · Label · Separator · Group · Shortcut

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `—` | `Dropdown Menu parts` |  | Re-exported from Dropdown Menu under Menubar names, with the same props: icon, shortcut, description, variant. |

## Behavior

- Once a menu is open, hovering another trigger opens that one instead; the bar stays in menu mode until Escape or a click outside.
- Shortcuts align in one column across every menu row, the key on its own column and modifiers stacked to its left. They are display only.
- Triggers get a hover wash only while nothing is open, so the bar never shows two backgrounds at once.
- Rows without icons indent to the icon column automatically when any row in that menu has one.

## Motion

- The first menu grows from its trigger (scale 0.96 and a 4px drop, 180ms expo ease-out).
- Moving between open menus swaps the popups on the same frame while one pill slides under the triggers on the snappy spring, so the bar reads as a single control.
- Reduced motion jumps the pill and keeps only fades.

## Accessibility

- Base UI Menubar: role menubar with menuitem triggers and one tab stop for the whole bar.
- Left and Right move between menus (opening the next one when a menu is already open), Down opens, Escape closes and returns focus to the trigger.
- Give the bar an aria-label. Shortcuts are exposed as aria-keyshortcuts on each row.
