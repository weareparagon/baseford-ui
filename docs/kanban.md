# Kanban

Cards lean into the drag, land on an insertion line and move by menu too.

```bash
npx shadcn@latest add weareparagon/baseford-ui/kanban
```

Source: [components/ui/kanban.tsx](../components/ui/kanban.tsx)

## Usage

```tsx
import { Kanban } from "@/components/ui/kanban";

<Kanban
  aria-label="Hangar 3 work orders"
  className="h-[480px]"
  columns={[
    { id: "todo", title: "Open" },
    { id: "doing", title: "In work", limit: 3 },
    { id: "done", title: "Signed off" },
  ]}
  value={orders}
  onValueChange={setOrders}
  onCardMove={({ card, to, index }) => api.moveWorkOrder(card.id, to, index)}
  getCardLabel={(order) => order.title}
  renderCard={(order) => <WorkOrderCard order={order} />}
/>
```

## Props

### Kanban

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `{ id: string; title: string; limit?: number }[]` |  | Left to right. A limit turns the count into n/limit, and a warning once it's passed. |
| `value` | `T[] (T extends { id: string; column: string })` |  | Every card. Order within a column is the order in this array. Controlled. |
| `defaultValue` | `T[]` | `[]` | Starting cards when uncontrolled. |
| `onValueChange` | `(cards: T[]) => void` |  | The whole new array after any move. |
| `onCardMove` | `(move: { card: T; from: string; to: string; index: number }) => void` |  | Once per move, with what moved and where. The place to save. |
| `renderCard` (required) | `(card: T) => ReactNode` |  | The card's content. The whole card is the drag handle; the move menu sits in its top-right corner. |
| `getCardLabel` (required) | `(card: T) => string` |  | Plain-text name for the menu trigger and the announcements. |
| `emptyLabel` | `string` | `"No cards"` | Shown in an empty column. It reads Drop here while a card is over it. |
| `disabled` | `boolean` | `false` | Freezes the board: no dragging, no menus. |
| `className` | `string` |  | Give the board a height and the columns fill it and scroll on their own. |

## Behavior

- The card you picked up stays in its slot, dimmed and dashed, so nothing reflows under the pointer and the hit test never flickers. A line shows where it will land, and no line appears when the drop would change nothing.
- Releasing away from every column, or pressing Escape, flies the card home. Near the board's edges it scrolls sideways; near a column's top or bottom that column scrolls.
- Mouse and pen start after 5px; touch waits for a 200ms hold, so a swipe still scrolls the board. Limits are soft: a fourth card in a 3-card column is allowed and the count says so.
- Menu moves wait for the menu to close before the card goes, so the popup never loses its anchor mid-exit.

## Motion

- The dragged card rides a fixed layer above the page at scale 1.03 with the pop shadow, leaning up to 4° with horizontal speed (spring 380/30) and righting itself when the hand stops.
- On drop it flies into its measured slot on the soft spring while its shadow settles; cards around it slide aside on the same spring. Menu moves between columns fly the same way, so the eye follows the card.
- The insertion line glides between gaps on the follow spring and counts roll. Reduced motion keeps the ghost under the pointer but drops the lean, the scale and every flight: cards land in place.

## Accessibility

- Each column is a labeled section with a list. Each card has a move button named Move <label> that opens a menu: Move up, Move down, and Move to any other column with its count.
- Alt with the arrow keys moves the focused card without opening the menu (up, down, and to the neighboring column), and focus follows the card wherever it lands.
- A polite live region announces each move with the column and position, and returns and cancellations. Counts carry a hidden "cards" and the over-limit warning in words.
