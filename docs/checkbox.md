# Checkbox

Draws its tick, bends it into a dash when mixed, squashes on press.

```bash
npx shadcn@latest add weareparagon/baseford-ui/checkbox
```

Source: [components/ui/checkbox.tsx](../components/ui/checkbox.tsx)

## Usage

```tsx
import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox";

<Checkbox label="Remember this workstation" description="Until shift change" />

// A select-all that goes mixed when some children are ticked.
const [value, setValue] = useState<string[]>([]);

<CheckboxGroup aria-label="Paging rules" value={value} onValueChange={setValue} allValues={["inlet", "crah"]}>
  <Checkbox parent label="Any of these happen" />
  <Checkbox value="inlet" label="A rack inlet passes 27 °C" />
  <Checkbox value="crah" label="A cooling unit trips" />
</CheckboxGroup>
```

## Props

### Checkbox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | Visible label. Wraps the box in a label so the words are part of the target. |
| `description` | `ReactNode` |  | Secondary line under the label, linked with aria-describedby. |
| `checked` | `boolean` |  | Controlled state. Pair with onCheckedChange. |
| `defaultChecked` | `boolean` | `false` | Uncontrolled initial state. |
| `onCheckedChange` | `(checked: boolean, details) => void` |  | Called when the box is ticked or unticked. |
| `indeterminate` | `boolean` | `false` | Mixed state, drawn as a dash. A parent inside CheckboxGroup sets it for you. |
| `parent` | `boolean` | `false` | Inside a CheckboxGroup with allValues, becomes the select-all for the group. |
| `value` | `string` |  | Identifies the box inside a CheckboxGroup and is submitted with the form. |
| `size` | `"sm" \| "md"` | `"md"` | 14px or 16px box, with 12.5px or 13px label. |
| `invalid` | `boolean` | `false` | Danger border and aria-invalid. Also follows Field validity when wrapped in one. |
| `disabled` | `boolean` | `false` | Dims the whole row and removes it from the tab order. |
| `readOnly` | `boolean` | `false` | Shows the state without hover, press or toggling. |
| `name` | `string` |  | Form field name for the hidden input. |
| `className` | `string` |  | Applied to the label when there is one, otherwise to the box. |

### CheckboxGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` |  | Controlled list of ticked values. |
| `defaultValue` | `string[]` |  | Uncontrolled initial list. |
| `onValueChange` | `(value: string[], details) => void` |  | Called with the new list. |
| `allValues` | `string[]` |  | Every child value. Required for a parent checkbox. |
| `disabled` | `boolean` | `false` | Disables every checkbox in the group. |

## Behavior

- The tick and the dash are one three-point path, so going from mixed to all bends the stroke into a tick instead of swapping icons.
- Unticking erases the stroke without bending it, even when the last shape was the dash.
- Long labels wrap beside the box; the box stays aligned to the first line.
- Without a label the box grows an invisible 44px hit area for touch at both sizes; with one, the whole label is the target.

## Motion

- The tick draws in 240ms on the expo ease-out after a 30ms beat for the fill; erasing takes 100ms.
- Tick to dash bends on the snappy spring (520/38), settling in about 250ms.
- The box squashes to 0.86 while pressed, from the box or the words. Reduced motion drops the draw, bend and squash and keeps a 120ms fade.

## Accessibility

- role=checkbox with aria-checked, including mixed for the indeterminate state; Space toggles.
- Label and description are wired to the box, so it reads as “Deploy fails, Production and preview environments, checkbox”.
- invalid sets aria-invalid; point aria-errormessage or aria-describedby at the message that explains it.
