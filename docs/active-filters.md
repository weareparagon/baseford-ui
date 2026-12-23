# Active Filters

Applied filters as removable chips that close ranks, fold to +N and undo.

```bash
npx shadcn@latest add weareparagon/baseford-ui/active-filters
```

Source: [components/ui/active-filters.tsx](../components/ui/active-filters.tsx)

## Usage

```tsx
import { ActiveFilters } from "@/components/ui/active-filters";

const [filters, setFilters] = useState([
  { id: "status", field: "Status", value: ["Running", "Queued"] },
  { id: "machine", field: "Machine", value: "VMC-03" },
  { id: "cycle", field: "Cycle time", operator: "over", value: "45 min" },
]);

<ActiveFilters value={filters} onValueChange={setFilters} onEdit={(f) => openEditor(f.id)} />
```

## Props

### ActiveFilters

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `ActiveFilter[]` |  | { id, field, operator?, value, icon? }, controlled. operator defaults to “is”. |
| `defaultValue` | `ActiveFilter[]` | `[]` | Filters, uncontrolled. |
| `onValueChange` | `(filters: ActiveFilter[]) => void` |  | Called after a remove, Clear all or Undo. |
| `onEdit` | `(filter, trigger: HTMLElement) => void` |  | Makes each chip’s body a button, e.g. to reopen that filter’s editor anchored to it. |
| `overflow` | `"collapse" \| "wrap"` | `"collapse"` | Keep one line and fold the rest into +N, or wrap every chip. |
| `clearable` | `boolean` | `true` | Show Clear all when two or more filters are applied. |
| `undoTimeout` | `number` | `6000` | How long Undo is offered after Clear all, in ms. 0 turns it off. |
| `empty` | `ReactNode` | `"No filters applied"` | Shown when nothing is applied, holding the row’s height. |
| `aria-label` | `string` | `"Active filters"` | Name of the toolbar. |

## Behavior

- Collapse measures an invisible copy of every chip, so exactly as many show as fit beside +N and Clear all; the first chip truncates its value rather than vanish.
- Pressing +N expands in place and moves focus to the first chip that was hidden; Show less folds them back and returns focus to +N.
- Clear all is undoable for six seconds; the offer lapses early if the filters change from elsewhere.
- More than two values read “Paid, Refunded +1”, with the full list in the chip’s title.

## Motion

- A removed chip leaves in 140ms, scaling to 0.9 with a 2px blur, while its neighbors slide into the gap on the snappy spring (layout, popLayout).
- Hovering × dims the chip it will remove to half opacity over 150ms, so the target is never in doubt. The +N count rolls with NumberFlow.
- Reduced motion keeps the fades and drops the scale, blur and sliding.

## Accessibility

- A Base UI toolbar: one Tab stop, arrow keys move between chips, Backspace or Delete removes the focused one.
- After a removal, focus lands on the neighbor that took its place, never on the page body. Each × is named “Remove filter: Status is Paid”.
- A polite live region announces removals, Clear all and Undo.
