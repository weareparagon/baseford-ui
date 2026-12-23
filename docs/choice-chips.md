# Choice Chips

Filter chips whose check grows the chip open, with rolling counts and clear.

```bash
npx shadcn@latest add weareparagon/baseford-ui/choice-chips
```

Source: [components/ui/choice-chips.tsx](../components/ui/choice-chips.tsx)

## Usage

```tsx
import { ChoiceChip, ChoiceChips } from "@/components/ui/choice-chips";

<ChoiceChips aria-label="Status" defaultValue={["parts"]}>
  <ChoiceChip value="closed" count={103}>Closed</ChoiceChip>
  <ChoiceChip value="inwork" count={18}>In work</ChoiceChip>
  <ChoiceChip value="parts" count={8}>Awaiting parts</ChoiceChip>
</ChoiceChips>

// One choice that can be undone.
<ChoiceChips aria-label="Location" multiple={false} clearLabel="Any" value={location} onValueChange={setLocation}>
  <ChoiceChip value="hangar1">Hangar 1</ChoiceChip>
  <ChoiceChip value="line">Flight line</ChoiceChip>
</ChoiceChips>
```

## Props

### ChoiceChips

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` |  | Selected values, controlled. Holds zero or one value when multiple is false. |
| `defaultValue` | `string[]` | `[]` | Selected values, uncontrolled. |
| `onValueChange` | `(value: string[]) => void` |  | Called with the new selection, including after Clear. |
| `multiple` | `boolean` | `true` | Any number of chips, or at most one. Pressing the selected chip again deselects it either way. |
| `clearable` | `boolean` | `true` | Show a clear chip at the end of the row while anything is selected. |
| `clearLabel` | `string` | `"Clear"` | Label on the clear chip. "Any" reads better for a single choice. |
| `clearedAnnouncement` | `string` | `"Selection cleared"` | Read out by screen readers after the clear chip empties the selection. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall chips. |
| `disabled` | `boolean` | `false` | Disables every chip and hides the clear chip. |

### ChoiceChip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Identifies the chip in the group's value. |
| `icon` | `React.ReactNode` |  | A leading icon or status dot. It slides right as the check grows in. |
| `count` | `number` |  | A count after the label. When it changes, the digits roll. |
| `disabled` | `boolean` | `false` | Dims the chip and skips it in arrow-key navigation. |

## Behavior

- The check sits in a grid track that transitions from 0fr to 1fr, so the chip widens to fit it and the chips after it are pushed along smoothly instead of jumping.
- The clear chip appears at the end of the row, so nothing before it moves. Pressing it hands focus to the first chip rather than dropping it on the page.
- Long labels truncate at the width of the row; the count and check never get squeezed out.
- Counts can change underneath a selection (faceted filters) and roll in place without resizing the row mid-roll.

## Motion

- The check column opens over 260ms on the expo ease-out while the tick draws its stroke in 300ms, 75ms behind. Deselecting erases the tick in 100ms and closes the column on the same curve, reversing from wherever it is.
- Color inverts in 200ms; a press scales to 0.96 in 75ms. The clear chip pops in on the pop spring from 0.9 with a 2px blur and leaves in 120ms.
- Reduced motion shows the check at once, keeps the color change, and turns the clear chip into a 150ms fade.

## Accessibility

- A group of toggle buttons with aria-pressed. Label the group with aria-label or aria-labelledby.
- One Tab stop for the chips: arrows move between them, Home and End jump to the ends, Space or Enter toggles. The clear chip is its own Tab stop after them.
- A polite live region announces when the clear chip empties the selection, since the pressed states it resets are no longer focused.
