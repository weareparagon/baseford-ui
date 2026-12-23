# Status Grid

A dense wall of unit tiles with state shapes, group counts and a summary that filters.

```bash
npx shadcn@latest add weareparagon/baseford-ui/status-grid
```

Source: [components/ui/status-grid.tsx](../components/ui/status-grid.tsx)

## Usage

```tsx
import { StatusGrid } from "@/components/ui/status-grid";

<StatusGrid
  label="Flight line aircraft"
  units={[
    { id: "4-0119", group: "Alpha flight", state: "normal", reading: "FMC" },
    { id: "4-0124", group: "Alpha flight", state: "caution", reading: "PMC RDR" },
    { id: "4-0141", group: "Alpha flight", state: "fault", reading: "NMC ENG 2" },
  ]}
  onUnitSelect={(unit) => openRecord(unit.id)}
/>
```

## Props

### StatusGrid

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Names the grid for assistive tech: "Flight line", "Cell 4 machines". |
| `units` | `StatusUnit[]` |  | { id, state, reading?, group?, name?, href? }. With units the grid draws its summary, groups and tiles; without, compose the parts as children. |
| `filter` | `UnitState \| null` |  | The state the grid is narrowed to, controlled. null shows every unit. |
| `defaultFilter` | `UnitState \| null` | `null` | The starting filter when uncontrolled. |
| `onFilterChange` | `(filter: UnitState \| null) => void` |  | Called when a summary chip is pressed. Pressing the active chip clears it. |
| `onUnitSelect` | `(unit: StatusUnit) => void` |  | Called when a tile is pressed or activated from the keyboard. |
| `groupLabels` | `Record<string, string>` |  | Headings for group keys, when the key is not the heading. |
| `stateLabels` | `Partial<Record<UnitState, string>>` |  | Override the state words, e.g. { fault: "Down" }. |
| `tileMinWidth` | `number` | `84` | Narrowest a tile may get, in px. Columns fill the width from there. |

### StatusSummary

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `counts` (required) | `Record<UnitState, number>` |  | Units in each state. Chips are drawn worst first. |
| `total` | `number` |  | The figure on the All chip. Defaults to the sum of counts. |
| `filter` | `UnitState \| null` | `null` | The chip shown as pressed. |
| `onFilterChange` | `(filter: UnitState \| null) => void` |  | Leave out for a read-only summary: the chips become plain counts. |
| `stateLabels` | `Partial<Record<UnitState, string>>` |  | Override the state words. |

### StatusGridGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The group heading, and the section's accessible name. |
| `counts` | `Record<UnitState, number>` |  | Counts for the whole group, shown beside the heading. States at zero are left out. |
| `total` | `number` |  | Units in the group, shown after the counts. |
| `stateLabels` | `Partial<Record<UnitState, string>>` |  | Override the state words read after each count. |

### StatusTile

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `unit` (required) | `StatusUnit` |  | The unit drawn. A button, or a link when the unit has an href. Memoized on this object. |
| `stateLabels` | `Partial<Record<UnitState, string>>` |  | Override the state word used in the label and as the fallback reading. |

### StateShape

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `state` (required) | `"normal" \| "advisory" \| "caution" \| "fault" \| "offline"` |  | Circle, diamond, triangle, square, or a hollow ring. |
| `size` | `number` | `10` | Width and height in px. |

### useStatusGrid

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `units` (required) | `StatusUnit[]` |  | Returns { counts, total, groups, shown, filter, setFilter } for composing the parts yourself. |
| `options` | `{ filter?, defaultFilter?, onFilterChange? }` |  | The same controlled or uncontrolled filter the root takes. |

## Behavior

- Group counts always describe the whole group; the filter only decides which tiles are drawn, and a group with nothing to show is left out.
- A state at zero can't be filtered to. If the filtered state empties while you watch, the grid says so and offers Show all units.
- Tiles are memoized on the unit object and the roving tab stop lives in the DOM, so a feed that replaces only the changed units re-renders only those tiles, even at a few hundred.
- Ids and readings truncate inside a fixed 44px tile; a unit with no reading shows its state word instead.

## Motion

- A tile whose state changes is ringed once in its new tone: a 2px ring held for 45% of 1600ms, then eased out. Nothing animates at rest, so a wall of tiles stays still until something happens.
- Summary and group counts roll with NumberFlow; chips and tiles answer a press with scale 0.97 over 100ms.
- Reduced motion keeps the ring: it is a color fade with no movement, and it is the only signal that a tile changed.

## Accessibility

- A labeled group holding a filter group of toggle buttons (aria-pressed) and one labeled section per unit group. Each tile is named with its id, name, state and reading.
- The tiles are one tab stop. Left and Right move through them in reading order, Up and Down to the nearest tile in the next row as laid out, Home and End to the ends of the row, Ctrl+Home and Ctrl+End to the first and last tile. Enter or Space selects.
- State is never color alone: each has its own shape, and offline is also dashed and dimmed.
