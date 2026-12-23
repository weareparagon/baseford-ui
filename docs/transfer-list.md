# Transfer List

Two filterable lists where checked rows fly across and land highlighted.

```bash
npx shadcn@latest add weareparagon/baseford-ui/transfer-list
```

Source: [components/ui/transfer-list.tsx](../components/ui/transfer-list.tsx)

## Usage

```tsx
import { TransferList } from "@/components/ui/transfer-list";

<TransferList
  items={people}
  value={members}
  onValueChange={setMembers}
  titles={["Site staff", "On bridge"]}
  max={6}
/>
```

## Props

### TransferList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `TransferItem[]` |  | Every item: value, label, and optional description, disabled and leading (an avatar or icon). |
| `value` | `string[]` |  | Values on the chosen (right) side. Use with onValueChange. |
| `defaultValue` | `string[]` | `[]` | Starting chosen values when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` |  | Called after every move, with values in the items' order. |
| `titles` | `[string, string]` | `["Available", "Selected"]` | Headings for the two lists; also used in button labels and announcements. |
| `max` | `number` |  | Most the chosen side can hold. Moves stop at the limit and a line says why. |
| `searchPlaceholder` | `string` | `"Filter"` | Placeholder for both filter fields. |
| `empty` | `[string, string]` | `["Nothing left to add", "Nothing selected yet"]` | What each list says when it has nothing in it. |
| `disabled` | `boolean` | `false` | Disables both lists and the move buttons. |

## Behavior

- Both sides keep the items' original order, so a moved row lands where you'd look for it rather than at the bottom.
- Moves act on what you can see. Checks hidden by a filter stay checked and wait until the filter clears; the header counts and the move badge count only the visible ones.
- Disabled rows (the channel owner, say) show but can't be checked or moved, and select-all skips them.
- Double-click moves one row straight across. Shift-click checks a range from the last row you touched.

## Motion

- Rows moved with the pointer fly to their new place on the soft spring through a shared layout id, while their old neighbors close the gap; a wash on each arrival fades over 900ms so you can see where they landed.
- Filtering and keyboard moves never animate position: rows just fade in over 120ms. Counts and the move badge roll with NumberFlow; checks draw in 220ms.
- Reduced motion turns off the flight and the spring and keeps the arrival wash and fades.

## Accessibility

- Each list is a multi-select listbox with aria-activedescendant: Up and Down move, Shift extends, Space checks, Cmd or Ctrl+A checks everything visible, Enter moves the checked rows (or the active one) across, Escape clears.
- ArrowDown from a filter field enters its list. The active-row outline appears only for keyboard focus.
- Move buttons are named with what they'll do (Move 3 to In channel), and a polite status announces each move.
