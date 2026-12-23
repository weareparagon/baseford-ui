# Toggle Group

Single or multiple toggles; one wash slides, neighboring washes join.

```bash
npx shadcn@latest add weareparagon/baseford-ui/toggle-group
```

Source: [components/ui/toggle-group.tsx](../components/ui/toggle-group.tsx)

## Usage

```tsx
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

<ToggleGroup aria-label="View" value={view} onValueChange={setView} required>
  <ToggleGroupItem value="list"><ListIcon />List</ToggleGroupItem>
  <ToggleGroupItem value="board"><BoardIcon />Board</ToggleGroupItem>
</ToggleGroup>

<ToggleGroup aria-label="Formatting" multiple size="sm" defaultValue={["bold"]}>
  <ToggleGroupItem value="bold" label="Bold" shortcut="⌘ B"><BoldIcon /></ToggleGroupItem>
  <ToggleGroupItem value="italic" label="Italic" shortcut="⌘ I"><ItalicIcon /></ToggleGroupItem>
</ToggleGroup>
```

## Props

### ToggleGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value / defaultValue` | `string[]` | `[]` | The values that are on, controlled or not. |
| `onValueChange` | `(value: string[]) => void` |  | Called with the new list. |
| `multiple` | `boolean` | `false` | Several on at once (formatting), or one (alignment, view). |
| `required` | `boolean` | `false` | Single mode: one item always stays on; pressing it again does nothing. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Also sets which arrow keys move focus. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall overall, items inset 2px. |
| `disabled` | `boolean` | `false` | Disables every item. |
| `aria-label` | `string` |  | Names the group: "Text alignment". |

### ToggleGroupItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Identifies the item in the group's value. |
| `label` | `string` |  | Makes it an icon-only square: its accessible name and tooltip. |
| `tooltip` | `boolean \| ReactNode` | `true` | Icon-only: true shows the label, text shows something shorter, false hides it. |
| `shortcut` | `string` |  | Keycaps in the tooltip: "⌘ B". |
| `disabled` | `boolean` | `false` | Skipped by arrow keys and presses. |

## Behavior

- Single mode passes one wash from item to item, so the choice reads as a position that moves rather than one light going off and another on.
- Multiple mode gives each item its own wash, and adjacent ones square off their touching corners into one pill: bold, italic and underline together read as one run.
- required makes a single group behave like radios (a view is always chosen) while keeping toggle semantics; without it, pressing the current item turns it off.
- Icon-only items carry a label and a tooltip with their shortcut; items with text need neither.

## Motion

- The single wash slides on the snappy spring (stiffness 520, damping 38), with no overshoot you can see.
- Multiple-mode washes pop in from 0.85 on the pop spring and leave in 120ms; corners square and round again over 150ms as neighbors change.
- Items press to 0.95. Reduced motion moves the wash instantly and keeps a 100ms fade for the multiple-mode washes.

## Accessibility

- Base UI ToggleGroup: each item is a button with aria-pressed, and the group is one tab stop with roving focus.
- Arrow keys move focus (left and right, or up and down when vertical) and wrap; Space or Enter toggles. Moving focus never changes the value.
- Icon-only items are named by label; the wash is aria-hidden.
