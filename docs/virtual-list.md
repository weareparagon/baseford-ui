# Virtual List

A windowed listbox for 10,000 rows with measured heights and sticky group headers.

```bash
npx shadcn@latest add weareparagon/baseford-ui/virtual-list
```

Source: [components/ui/virtual-list.tsx](../components/ui/virtual-list.tsx)

## Usage

```tsx
import { VirtualList } from "@/components/ui/virtual-list";

// Keep these functions stable (module scope or useCallback): rows are
// re-derived only when items or these change.
const keyOf = (e: AuditEvent) => e.id;
const dayOf = (e: AuditEvent) => e.day;

<VirtualList
  aria-label="Operations log"
  className="h-[360px]"
  items={events}
  getKey={keyOf}
  groupBy={dayOf}
  estimateHeight={44}
  getTextValue={(e) => e.actor}
  onValueChange={(id) => openEvent(id)}
  renderItem={(e) => <AuditRow event={e} />}
/>
```

## Props

### VirtualList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `readonly T[]` |  | Every item. Only the rows in view, plus overscan, are rendered. |
| `renderItem` (required) | `(item: T, state: { index, active, selected }) => ReactNode` |  | The row’s content. The row itself (role, position, highlight, check) is provided. |
| `getKey` | `(item: T, index: number) => string \| number` | `index` | Stable key; also the selection value and the key measured heights are stored under. |
| `itemHeight` | `number` |  | Fixed row height in px. Leave it out to measure each row as it renders. |
| `estimateHeight` | `number` | `40` | Guess for rows not measured yet. A close guess keeps the scrollbar steady. |
| `overscan` | `number` | `6` | Rows rendered past each edge, so fast scrolls don’t show blank space. |
| `groupBy` | `(item: T) => string` |  | Groups consecutive items under sticky headers. Sort items by group first. |
| `headerHeight` | `number` | `28` | Height of a group header in px. |
| `renderGroupHeader` | `(label: string, count: number) => ReactNode` |  | Custom header. It must be opaque; it covers rows as they pass under it. |
| `getTextValue` | `(item: T) => string` |  | Text for type-to-jump. Defaults to the item when items are strings. |
| `value` | `string \| number \| null` |  | Controlled selected key. |
| `defaultValue` | `string \| number \| null` | `null` | Initially selected key when uncontrolled. |
| `onValueChange` | `(key, item: T) => void` |  | Called on click, Enter or Space. |
| `onActiveChange` | `(index: number, item: T) => void` |  | Called as the keyboard-active row moves, e.g. to drive a preview pane. |
| `onRangeChange` | `(first: number, last: number) => void` |  | Indexes of the first and last visible items, for a “1–8 of 10,000” readout. |
| `empty` | `ReactNode` | `"Nothing to show"` | Shown in place of the rows when items is empty. |

## Behavior

- Measured mode observes each rendered row; when a row above the viewport turns out taller or shorter than its estimate, the scroll moves by the same amount so the row you’re reading never jumps.
- A row reached by keyboard stays pinned in view while its neighbors are measured, and lets go the moment anything else scrolls the list.
- The window only re-renders when the first or last row changes; the sticky header’s push is written straight to its transform each frame.
- Heights are stored by key, so filtering or re-sorting keeps what has already been measured.

## Motion

- The sticky header is pushed up and out by the next day’s header, tied 1:1 to the scroll, not animated on a timer.
- The selected row’s check draws its path in 240ms on the expo ease-out. Reduced motion shows it drawn.
- Keyboard moves, Home/End and type-to-jump render and scroll instantly: this is a list people drive at speed.

## Accessibility

- A listbox with aria-activedescendant: one tab stop, the active row stays rendered even when scrolled away, so the reference never breaks.
- ↑/↓ move, Page Up/Down move a screen, Home/End jump, Enter or Space selects, and typing letters jumps to the next match without firing app-wide shortcuts.
- Options carry aria-setsize and aria-posinset because most of them are not in the DOM; grouped rows sit in role=group labeled by the day.
- Arriving by Tab lands on the selected row, else the first visible one; only keyboard focus draws the ring.
