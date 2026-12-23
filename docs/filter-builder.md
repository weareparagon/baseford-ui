# Filter Builder

Filters written as sentences, each word a dropdown, with an all-or-any switch.

```bash
npx shadcn@latest add weareparagon/baseford-ui/filter-builder
```

Source: [components/ui/filter-builder.tsx](../components/ui/filter-builder.tsx)

## Usage

```tsx
import { FilterBuilder, matchesFilters, type FilterField, type FilterGroup } from "@/components/ui/filter-builder";

const fields: FilterField[] = [
  { key: "stage", label: "Stage", type: "option", options: [{ value: "parts", label: "Awaiting parts" }, { value: "work", label: "In work" }] },
  { key: "hours", label: "Labor (h)", type: "number" },
  { key: "tail", label: "Tail", type: "text" },
];

const [group, setGroup] = useState<FilterGroup>({ conjunction: "and", rules: [] });
const visible = workOrders.filter((d) => matchesFilters(d, group, fields));

<FilterBuilder fields={fields} value={group} onValueChange={setGroup} />
```

## Props

### FilterBuilder

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` (required) | `FilterField[]` |  | { key, label, type: "option" \| "text" \| "number", options?, icon?, unit?, placeholder? }. |
| `value` | `FilterGroup` |  | { conjunction: "and" \| "or", rules: { id, field, operator, value }[] }, controlled. |
| `defaultValue` | `FilterGroup` | `{ conjunction: "and", rules: [] }` | The group, uncontrolled. |
| `onValueChange` | `(group: FilterGroup) => void` |  | Called on every edit, including incomplete rows. |
| `container` | `HTMLElement \| null` |  | Portal target for the menus. Defaults to document.body. |

### matchesFilters

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `record` (required) | `Record<string, unknown>` |  | One row, read by each field’s key. Returns a boolean. |
| `group` (required) | `FilterGroup` |  | Incomplete rules are skipped; an empty group matches everything. |
| `fields` (required) | `FilterField[]` |  | The same fields the builder uses. |

### isRuleComplete

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rule` (required) | `FilterRule` |  | True once the rule has what its operator needs. |
| `fields` (required) | `FilterField[]` |  | Used to look up the field’s type and operators. |

## Behavior

- Adding a filter hands straight over to its value: an option list opens, a text or number field takes the caret.
- Switching operator carries the value across: “is Proposal” becomes “is any of Proposal”, and back keeps the first. Switching field resets the value.
- Rows without a value stay visible with a dashed value slot and are left out of matching; the footer says how many still need one.
- One conjunction governs the group; any “and” in the list toggles all of them, so there is never a mixed sentence.

## Motion

- Rows open to height and drop in from 4px over 240ms on the expo ease-out, and close in 160ms, so the list makes room instead of jumping.
- Changing and to or rolls the word 10px on the snappy spring, each row 30ms after the one above, so the change reads down the sentence.
- Segment labels swap in place with a 6px lift and 2px blur. Reduced motion keeps crossfades only.

## Accessibility

- Each segment is a Base UI select or a labeled input, named “Field”, “Operator” and “Stage value”; Add filter is a menu.
- Removing a row moves focus to the row that slid into its place, or to Add filter when none are left.
- A polite live region announces added and removed filters and the switch between all and any.
