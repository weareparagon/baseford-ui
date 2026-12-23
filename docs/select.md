# Select

Opens over its trigger with the choice aligned, and the new value slides in from where it was picked.

```bash
npx shadcn@latest add weareparagon/baseford-ui/select
```

Source: [components/ui/select.tsx](../components/ui/select.tsx)

## Usage

```tsx
import { Select, SelectItem, SelectLabel, SelectPopup, SelectTrigger } from "@/components/ui/select";

const roles = [
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
  { value: "viewer", label: "Viewer" },
];

<Select items={roles} defaultValue="member">
  <SelectLabel>Role</SelectLabel>
  <SelectTrigger />
  <SelectPopup>
    {roles.map((r) => (
      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
    ))}
  </SelectPopup>
</Select>
```

## Props

### Select

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `{ value, label }[] \| { value, items }[] \| Record<string, ReactNode>` |  | The options, flat or grouped. Lets the trigger show labels and know which way a new choice came from. |
| `value` | `Value \| null` |  | The chosen value, when controlled. |
| `defaultValue` | `Value \| null` |  | The initial value, when uncontrolled. |
| `onValueChange` | `(value, details) => void` |  | Called with the new value when an item is chosen. |
| `disabled` | `boolean` | `false` | Dims the trigger and ignores input. |
| `readOnly` | `boolean` | `false` | Shows the value as plain text with no chevron; the list won't open to change it. |
| `name` | `string` |  | Submits the value with a surrounding form. |

### SelectTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | `ReactNode` | `"Select…"` | Shown in the faint step while nothing is chosen. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |
| `icon` | `ReactNode` |  | Decorative icon before the value. |
| `invalid` | `boolean` | `false` | Danger border and aria-invalid, for use outside a Field. |
| `children` | `(value) => ReactNode` |  | Render the chosen value yourself instead of its label. |

### SelectPopup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `alignItemWithTrigger` | `boolean` | `true` | Overlap the trigger so the chosen item sits over the value. Off for touch and when there isn't room. |
| `side` | `"top" \| "bottom"` | `"bottom"` | Where the list opens when not aligned over the trigger. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Alignment along the trigger in that mode. |
| `sideOffset` | `number` | `6` | Gap from the trigger in pixels. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the popup. Defaults to document.body. |

### SelectItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `Value` |  | What choosing this item sets. |
| `description` | `ReactNode` |  | A quieter second line under the label. |
| `hint` | `ReactNode` |  | Right-aligned mono meta: a code, a count, a shortcut. |
| `icon` | `ReactNode` |  | Decorative icon before the label. |
| `disabled` | `boolean` | `false` | Reachable by arrow keys but can't be chosen. |

### SelectGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | Mono section heading, announced as the group's name. |

### SelectLabel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | Visible label; clicking it focuses the trigger. |

### SelectSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A hairline between groups of items. |

## Behavior

- Aligned mode lines the chosen item up over the trigger's text, and grows to the viewport edges like a native menu; scroll arrows appear at whichever end has more.
- Near the top or bottom of the viewport, or on touch, it falls back to a regular dropdown below the trigger.
- The check sits in its own column, so hints and long labels never shift when the selection moves. Long labels truncate; the trigger truncates the same way.
- Disabled items stay reachable by arrow keys, with the highlight dimmed, so people can discover why an option is unavailable.

## Motion

- One highlight for the whole list glides after the pointer on the follow spring (650/45) and jumps on arrow keys, where motion would read as lag.
- Below the trigger the popup grows from it: scale 0.96 and opacity in 160ms on the expo ease-out, out in 100ms. Aligned over the trigger it only fades, because a scale would skew the alignment Base UI measures.
- The new value slides 8px in from the side of the list it was picked from, with a 2px blur that clears, in 220ms; the old one leaves the other way inside the same box.
- Reduced motion keeps the fades and drops scale, travel, blur and the glide.

## Accessibility

- Base UI's select: a button with aria-haspopup that opens a listbox; options carry aria-selected, groups are labeled by their heading.
- Space, Enter or arrows open it; arrows, Home and End move; typing jumps to the first matching label; Escape closes and returns focus to the trigger.
- SelectLabel names the trigger. Use aria-label on SelectTrigger when there's no visible label.
