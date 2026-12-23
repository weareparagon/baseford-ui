# Radio Group

One choice from a few, with a dot that springs in and arrow-key roving.

```bash
npx shadcn@latest add weareparagon/baseford-ui/radio-group
```

Source: [components/ui/radio-group.tsx](../components/ui/radio-group.tsx)

## Usage

```tsx
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

<RadioGroup aria-label="Pass plan" defaultValue="full">
  <RadioGroupItem value="housekeeping" label="Housekeeping only" description="Health telemetry, about 0.4 GB" />
  <RadioGroupItem value="full" label="Full downlink" description="Payload and telemetry, 6.2 GB" />
</RadioGroup>
```

## Props

### RadioGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | Controlled selected value. |
| `defaultValue` | `string` |  | Uncontrolled initial value. |
| `onValueChange` | `(value: string, details) => void` |  | Called when the selection changes, by pointer or arrow key. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Stacked with 12px between options, or a wrapping row with 20px between. |
| `size` | `"sm" \| "md"` | `"md"` | 14px or 16px ring, with 12.5px or 13px labels. |
| `invalid` | `boolean` | `false` | Danger rings on every option, for a required choice left empty after submit. |
| `name` | `string` |  | Form field name. |
| `required` | `boolean` | `false` | A value must be chosen before the form submits. |
| `disabled` | `boolean` | `false` | Disables the whole group. |
| `readOnly` | `boolean` | `false` | Shows the value without allowing a change. |

### RadioGroupItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The value this option selects. |
| `label` (required) | `ReactNode` |  | Visible label. The whole label is the target. |
| `description` | `ReactNode` |  | A quieter line under the label, linked as the description. |
| `disabled` | `boolean` | `false` | Dims the option and skips it during arrow navigation. |

## Behavior

- Arrow keys move and select in one step, skipping disabled options; Tab enters on the selected option and leaves the group.
- Say why an option is disabled in its description, so the reason is visible and read out.
- Descriptions wrap under the label rather than truncating; the ring stays aligned to the first line.

## Motion

- The ring fills in 150ms while the center dot springs from 0.2 to full size on the pop spring (600/30, mass 0.6), settling in about 180ms with no visible wobble.
- Deselecting shrinks the dot away in 100ms. The ring squashes to 0.86 while pressed.
- Reduced motion keeps a 120ms fade on the dot and drops the spring and the squash.

## Accessibility

- role=radiogroup with role=radio children and roving focus, so the group is a single tab stop.
- Label the group with aria-labelledby pointing at the visible heading; descriptions are wired with aria-describedby.
- Space selects the focused option; Enter does not, matching native radios.
