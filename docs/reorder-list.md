# Reorder List

Lifts on press, springs neighbors aside and reorders from the keyboard too.

```bash
npx shadcn@latest add weareparagon/baseford-ui/reorder-list
```

Source: [components/ui/reorder-list.tsx](../components/ui/reorder-list.tsx)

## Usage

```tsx
import { ReorderList, ReorderListItem } from "@/components/ui/reorder-list";

const [order, setOrder] = useState(jobs.map((j) => j.id));

<ReorderList aria-label="VMC-04 queue" value={order} onValueChange={setOrder} onValueCommitted={save}>
  {jobs.map((job) => (
    <ReorderListItem key={job.id} value={job.id} label={job.title}>
      {job.title}
    </ReorderListItem>
  ))}
</ReorderList>
```

## Props

### ReorderList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` |  | The order, as item values. Controlled. |
| `defaultValue` | `string[]` |  | Starting order when uncontrolled. Defaults to the order the children are written in. |
| `onValueChange` | `(value: string[]) => void` |  | Called on every swap: live while dragging, and on each arrow press. |
| `onValueCommitted` | `(value: string[]) => void` |  | Called once when an item is dropped somewhere new. Save here, not in onValueChange. |
| `numbered` | `boolean` | `false` | Shows each item's position after its handle, rolling as items move. |
| `disabled` | `boolean` | `false` | No item can be picked up. |

### ReorderListItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique within the list. |
| `label` (required) | `string` |  | Plain-text name for the handle's label and the announcements. |
| `disabled` | `boolean` | `false` | This item can't be picked up. Others can still move past it. |
| `handle` | `boolean` | `true` | Render the grip at the start. Turn off to place a ReorderListHandle yourself. |

### ReorderListHandle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | Replaces the grip glyph. The button keeps its label, keyboard model and 44px touch target. |

### useReorderListItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(returns)` | `{ position: number; total: number; lifted: boolean }` |  | Call inside an item to render content that reacts to its place or to being held. |

## Behavior

- Only the handle starts a drag, so text in the row stays selectable and the page still scrolls on touch. The list scrolls itself when dragged near the edge of a scroll container.
- Escape during a pointer drag restores the order from before the drag and springs the item home; nothing is committed.
- onValueChange fires on every swap so the UI stays live; onValueCommitted fires once per drop, and only when the order actually changed.
- Children are kept in the order of value, so an uncontrolled list works with children written in any order. New children join the end.

## Motion

- The item lifts on press, before the pointer moves: scale 1.02 on the snappy spring, with the pop shadow and a stronger border.
- Siblings make room on the soft spring (260/28); keyboard moves use the snappy spring so they keep up with key repeat. The release settles on a stiff bounce (520/38) instead of drifting.
- Numbers roll to their new rank. Reduced motion drops the scale and the springs: rows swap in place and the numbers change without rolling.

## Accessibility

- Each handle is a button named Reorder <label>, described by the instructions, with aria-pressed while lifted.
- Space or Enter lifts and drops, ArrowUp and ArrowDown move, Home and End jump to the ends, Escape cancels, Tab drops in place. Alt with an arrow moves without lifting.
- A polite live region announces pick-up, each new position ("position 3 of 5"), the drop and cancellation.
