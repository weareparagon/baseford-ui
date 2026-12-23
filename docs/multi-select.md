# Multi Select

Chips that fit the field with a rolling +N, search, select all and clear.

```bash
npx shadcn@latest add weareparagon/baseford-ui/multi-select
```

Source: [components/ui/multi-select.tsx](../components/ui/multi-select.tsx)

## Usage

```tsx
import { MultiSelect } from "@/components/ui/multi-select";

<MultiSelect
  label="On-call contacts"
  options={[
    { value: "okafor", label: "R. Okafor", description: "Shift lead" },
    { value: "mehta", label: "A. Mehta", description: "Reliability engineer" },
  ]}
  defaultValue={["okafor"]}
  placeholder="Add contacts"
  noun="people"
/>
```

## Props

### MultiSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ value: string; label: string; icon?; description?; disabled? }[]` |  | Everything that can be picked. Icons show in the list and on chips. |
| `value` | `string[]` |  | Chosen values in the order they were picked, when controlled. |
| `defaultValue` | `string[]` | `[]` | Initial values, when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` |  | Called with the full list after every pick, removal, select all or clear. |
| `label` | `ReactNode` |  | Visible label for the field. Without one, pass aria-label. |
| `placeholder` | `string` | `"Select…"` | Shown in the field while nothing is picked. |
| `searchPlaceholder` | `string` | `"Search"` | Placeholder and accessible name of the search box in the popup. |
| `noun` | `string` | `"items"` | Used in the empty state and the clear button's label: “No people match…”, “Clear people”. |
| `selectAll` | `boolean` | `true` | Adds a Select all row that acts on what the search currently matches. |
| `disabled` | `boolean` | `false` | Dims the field and ignores input. |
| `invalid` | `boolean` | `false` | Danger border and aria-invalid. |
| `name` | `string` |  | Submits each value with a surrounding form. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the popup. Defaults to document.body. |

## Behavior

- An invisible copy of the chip row is measured on every change and resize, so the field shows as many whole chips as fit and a +N for the rest. The first chip always shows, truncating if it has to.
- The search survives each pick, so several results can be chosen from one query; it resets when the popup closes. Select all follows the search (“Select all 4 matches”), skips disabled options and turns into Deselect all.
- Backspace in an empty search takes back the last pick. No matches shows the query with a Clear search action.
- Disabled options stay visible and reachable so people can see who can't be picked, and are never added by Select all.

## Motion

- Chips pop in from scale 0.8 with a 2px blur on the snappy spring (520/38) and their neighbors slide into place with layout animation; exits are 120ms.
- The +N and the footer count roll their digits instead of swapping.
- Checkboxes squash to 0.88 while pressed and draw their tick in 200ms on the expo ease-out. The list highlight glides after the pointer and jumps on arrow keys.
- Reduced motion keeps short opacity fades and drops scale, blur, layout travel and the glide.

## Accessibility

- The field is Base UI's combobox trigger with a search input inside the popup; options are a multi-select listbox with aria-selected.
- The trigger is described by a hidden summary (“4 selected: Mina Okafor, …”), since chips truncate and overflow into +N.
- Arrows move through Select all and the options, Enter or click toggles, Escape closes and returns focus to the field. Clear is a separate labeled button with a 40px hit area.
