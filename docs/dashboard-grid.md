# Dashboard Grid

Panels that span by container width and reorder by drag or keyboard in edit mode.

```bash
npx shadcn@latest add weareparagon/baseford-ui/dashboard-grid
```

Source: [components/ui/dashboard-grid.tsx](../components/ui/dashboard-grid.tsx)

## Usage

```tsx
import { DashboardGrid, DashboardGridItem } from "@/components/ui/dashboard-grid";

const [order, setOrder] = useState(["oee", "rate", "alarms"]);

<DashboardGrid editing={editing} order={order} onOrderChange={setOrder} onOrderCommitted={saveLayout}>
  <DashboardGridItem value="oee" label="OEE" colSpan={{ base: 2, lg: 3 }}>…</DashboardGridItem>
  <DashboardGridItem value="rate" label="Throughput">…</DashboardGridItem>
  <DashboardGridItem value="alarms" label="Open alarms" colSpan={2} rowSpan={2}>…</DashboardGridItem>
</DashboardGrid>
```

## Props

### DashboardGrid

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `number \| { base?: number; md?: number; lg?: number }` | `{ base: 2, md: 4, lg: 6 }` | Columns by the grid's own width: base below 480px, md from 480px, lg from 840px. |
| `rowHeight` | `number` | `88` | Height of one row in px. |
| `gap` | `number` | `8` | Gap between panels in px. |
| `editing` | `boolean` | `false` | Edit mode. Panels show a grip and can be reordered. |
| `order` | `string[]` |  | Item values in order. Controlled. |
| `defaultOrder` | `string[]` |  | Starting order when uncontrolled. Defaults to the order of the children. |
| `onOrderChange` | `(order: string[]) => void` |  | Called on every swap, mid-drag and on each arrow press. |
| `onOrderCommitted` | `(order: string[]) => void` |  | Called once when a move is dropped somewhere new. The place to save. |

### DashboardGridItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique within the grid. |
| `label` (required) | `string` |  | Plain-text name for the grip's label and the announcements. |
| `colSpan` | `number \| { base?: number; md?: number; lg?: number }` | `1` | Columns to span at each grid width. Clamped to the columns available. |
| `rowSpan` | `number \| { base?: number; md?: number; lg?: number }` | `1` | Rows to span at each grid width. |
| `locked` | `boolean` | `false` | Cannot be picked up, and others cannot trade places with it by drag. |

## Behavior

- Spans and column counts switch on container queries, so the same dashboard works in a narrow side panel and a full page without knowing which it is in.
- The grid flows dense: a small panel backfills the gap a wide one leaves, so reordering never opens a hole. Visual order can differ from DOM order when that happens.
- A mouse picks a panel up anywhere after 4px of travel; touch uses the grip so the page still scrolls. Controls inside a panel never start a drag.
- After two panels trade places the pointer has to leave the neighbor before it can trade with it again, which stops panels of different sizes from flickering back and forth.
- Escape during a drag, or a canceled pointer, restores the order from before the lift. Children added later join the end.

## Motion

- Neighbors spring from their old slot to the new one on the soft spring (stiffness 520, damping 52); keyboard moves use the snappy spring so they keep up with key repeat.
- Positions are plain motion values offset by the measured slot change, so a move interrupted mid-flight continues from where it is and the held panel never jumps from the pointer.
- The lifted panel scales to 1.02 with the pop shadow and a dashed slot marks where it will land. The grip pops in from 0.9 scale when edit mode starts.
- Reduced motion: panels change places instantly, the lift has no scale, and the drag still follows the pointer.

## Accessibility

- Each grip is a button named "Reorder <label>" with aria-pressed while lifted and the instructions as its description.
- Space or Enter lifts, arrows move (left and right by order, up and down to the nearest panel in the next row), Home and End jump, Space drops, Escape cancels. Alt with an arrow moves without lifting.
- A polite live region announces the lift, each new position ("position 3 of 7"), the drop and the cancel. Tabbing away drops the panel where it is.
