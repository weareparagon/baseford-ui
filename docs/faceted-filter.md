# Faceted Filter

A filter button whose searchable popover ticks values, counts roll, chips collapse to +N.

```bash
npx shadcn@latest add weareparagon/baseford-ui/faceted-filter
```

Source: [components/ui/faceted-filter.tsx](../components/ui/faceted-filter.tsx)

## Usage

```tsx
import { FacetedFilter } from "@/components/ui/faceted-filter";

const [status, setStatus] = useState<string[]>([]);

<FacetedFilter
  title="Status"
  noun="statuses"
  value={status}
  onValueChange={setStatus}
  options={[
    { value: "parts", label: "Awaiting parts", count: 10 },
    { value: "work", label: "In work", count: 8 },
    { value: "closed", label: "Closed", count: 15 },
  ]}
/>
```

## Props

### FacetedFilter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `string` |  | The facet's name, on the trigger and as the popup's label. |
| `options` (required) | `FacetOption[]` |  | { value, label, icon?, count?, disabled? }. Counts show when any option has one. |
| `value` | `string[]` |  | Selected values, controlled. |
| `defaultValue` | `string[]` | `[]` | Selected values, uncontrolled. |
| `onValueChange` | `(value: string[]) => void` |  | Called on every tick, untick and clear. |
| `maxChips` | `number` | `2` | Chips on the trigger before the rest fold into +N. |
| `searchPlaceholder` | `string` |  | Placeholder in the popup's search. Defaults to the title. |
| `noun` | `string` |  | Plural for the empty search: “No statuses match”. Defaults to the title, lowercased. |
| `size` | `"sm" \| "md"` | `"sm"` | 28px or 32px tall, to sit in a toolbar. |
| `disabled` | `boolean` | `false` | Dims the trigger and ignores input. |
| `container` | `HTMLElement \| ShadowRoot \| RefObject` |  | Portal target for the popup. Defaults to document.body. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the popup opens or closes. |

## Behavior

- The search keeps its query after each tick, so several matches can be picked from one search; it clears when the popup closes.
- Typing highlights the first match, so a name and Enter is enough. Backspace in an empty search takes back the last value ticked.
- Chips follow the list’s order rather than the order they were ticked, and long labels truncate at 9rem on the trigger, never in the list.
- Pass counts computed against the other active filters and they tell people what ticking a value would give them; a zero stays pickable but dims.

## Motion

- The popup grows from the trigger in 160ms on the expo ease-out and leaves in 100ms. Its footer opens to height over 200ms when the first value is ticked.
- Chips pop in on the snappy spring from 0.85 with a 2px blur while the trigger’s width tweens 240ms, so the button grows instead of snapping. The plus turns into a filled dot on the pop spring.
- Ticks draw in 200ms; counts roll with NumberFlow; one highlight glides after the pointer and jumps for the arrow keys.
- Reduced motion keeps short fades and drops scale, blur, the width tween and the path draw.

## Accessibility

- Built on the Base UI combobox with the search inside the popup: arrows move, Enter toggles, Escape closes and returns focus to the trigger.
- The trigger’s name reads the facet and what is picked (“Status: In progress, In review”), and the search is described by the selected count.
- Clearing hands focus back to the search so the popup never loses it.
