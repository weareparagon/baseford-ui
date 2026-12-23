# View Menu

Display options that stay open while you toggle, count what changed, and reset.

```bash
npx shadcn@latest add weareparagon/baseford-ui/view-menu
```

Source: [components/ui/view-menu.tsx](../components/ui/view-menu.tsx)

## Usage

```tsx
import {
  ViewMenu, ViewMenuTrigger, ViewMenuContent, ViewMenuGroup, ViewMenuLabel,
  ViewMenuCheckboxItem, ViewMenuRadioGroup, ViewMenuRadioItem,
  ViewMenuSeparator, ViewMenuReset, useViewOptions,
} from "@/components/ui/view-menu";

const DEFAULTS = { assignee: true, closed: false, density: "standard" };

function WorkOrderView() {
  const { view, set, reset, changed } = useViewOptions(DEFAULTS);
  return (
    <ViewMenu changed={changed}>
      <ViewMenuTrigger />
      <ViewMenuContent>
        <ViewMenuGroup>
          <ViewMenuLabel>Columns</ViewMenuLabel>
          <ViewMenuCheckboxItem checked={view.assignee} onCheckedChange={(v) => set("assignee", v)}>
            Assignee
          </ViewMenuCheckboxItem>
        </ViewMenuGroup>
        <ViewMenuSeparator />
        <ViewMenuRadioGroup value={view.density} onValueChange={(v) => set("density", v)}>
          <ViewMenuLabel>Density</ViewMenuLabel>
          <ViewMenuRadioItem value="compact">Compact</ViewMenuRadioItem>
          <ViewMenuRadioItem value="standard">Standard</ViewMenuRadioItem>
          <ViewMenuRadioItem value="comfortable">Comfortable</ViewMenuRadioItem>
        </ViewMenuRadioGroup>
        <ViewMenuSeparator />
        <ViewMenuReset onClick={reset} />
      </ViewMenuContent>
    </ViewMenu>
  );
}
```

## Props

### ViewMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `changed` | `number \| boolean` | `0` | How many options differ from the default. Shown on the trigger and enables ViewMenuReset. |
| `open` | `boolean` |  | Controlled open state, with onOpenChange. Uncontrolled by default. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the menu opens or closes. |

### ViewMenuTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `icon` | `ReactNode` |  | Replaces the sliders icon. Pass null for none. |
| `children` | `ReactNode` | `"View"` | The label. |

### ViewMenuContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Preferred side of the trigger. |
| `align` | `"start" \| "center" \| "end"` | `"end"` | Alignment along that side. View menus usually sit at the right of a header. |
| `sideOffset` | `number` | `6` | Gap to the trigger in px. |
| `container` | `HTMLElement \| RefObject` |  | Where the menu is portaled. Defaults to the body. |

### ViewMenuCheckboxItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  | Controlled state, with onCheckedChange. Or defaultChecked. |
| `onCheckedChange` | `(checked: boolean) => void` |  | Called on toggle. The menu stays open. |
| `shortcut` | `string` |  | Keys shown at the end of the row as glyphs, e.g. "⇧⌘H". Display only. |
| `disabled` | `boolean` | `false` | Dims the row and skips it. |

### ViewMenuRadioGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The chosen option, with onValueChange. Or defaultValue. |
| `onValueChange` | `(value: string) => void` |  | Called when another option is chosen. The menu stays open. |

### ViewMenuRadioItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The option this row stands for. |
| `hint` | `ReactNode` |  | A quiet value at the end of the row, such as a row height. |
| `shortcut` | `string` |  | Keys shown at the end of the row. |

### ViewMenuItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` |  | A 16px icon in the lead column. |
| `shortcut` | `string` |  | Keys shown at the end of the row. |
| `onClick` | `(event) => void` |  | Runs the command. The menu closes. |

### ViewMenuReset

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `changed` | `boolean` |  | Overrides the root's count. The row is disabled while nothing differs. |
| `onClick` | `(event) => void` |  | Put your reset here. |
| `children` | `ReactNode` | `"Reset to default"` | The label. |

### ViewMenuSub / ViewMenuSubTrigger / ViewMenuSubContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `ReactNode` |  | On the trigger: the submenu's current choice, shown at the end of the row. |
| `icon` | `ReactNode` |  | On the trigger: a 16px icon in the lead column. |
| `sideOffset` | `number` | `6` | On the content: gap to the parent menu. |

### ViewMenuGroup / ViewMenuLabel / ViewMenuSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A group names its rows with the label inside it; the separator is a hairline. |

### useViewOptions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaults` (required) | `Record<string, string \| number \| boolean>` |  | The default view. Keep the object stable (module scope or useMemo). |
| `initial` | `Partial<defaults>` |  | A saved view to start from. Returns { view, set, reset, changed, setView }. |

## Behavior

- Checkbox and radio rows keep the menu open so several options can be changed in one visit; command rows and Reset close it.
- The trigger always reserves the count's box, showing a quiet 0 at rest, so the header never shifts when the first option changes.
- Reset is disabled until something differs from the defaults, and says so to assistive tech rather than silently doing nothing.
- A submenu trigger can show its current choice at the end of the row, so grouping or sorting reads without opening it.
- Every row keeps a 16px lead column, so labels line up whether the row has a tick, a dot, an icon or nothing.

## Motion

- The popup grows from the trigger: scale 0.96 and a 4px drift, 180ms on the expo ease-out; it leaves in 120ms.
- A tick draws in over 280ms and withdraws in 120ms; the radio dot glides to the new choice on the snappy spring.
- One highlight follows the pointer on a spring and jumps for arrow keys, so keyboard use never waits on animation.
- Reduced motion drops the scale, drift, dot glide and highlight spring; ticks appear at once.

## Accessibility

- Built on the menu primitive: menuitemcheckbox and menuitemradio roles, arrow keys, Home and End, typeahead, Escape, and the right arrow for the submenu.
- The trigger's name includes how many options differ from the default, so the count is not visual only.
- Group labels are tied to their groups; shortcuts are exposed with aria-keyshortcuts and hidden on touch.
