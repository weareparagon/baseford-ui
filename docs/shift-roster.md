# Shift Roster

People by days crew grid: type a shift code, drag to fill, see coverage and hours.

```bash
npx shadcn@latest add weareparagon/baseford-ui/shift-roster
```

Source: [components/ui/shift-roster.tsx](../components/ui/shift-roster.tsx)

## Usage

```tsx
import { ShiftRoster, rosterKey, type RosterValue } from "@/components/ui/shift-roster";

const crew = [
  { id: "okafor", name: "R. Okafor", role: "Lead" },
  { id: "tanaka", name: "J. Tanaka", role: "B1" },
];
const [roster, setRoster] = useState<RosterValue>({
  [rosterKey("okafor", new Date(2026, 4, 11))]: "D",
});

<ShiftRoster
  people={crew}
  value={roster}
  onChange={setRoster}
  defaultStart={new Date(2026, 4, 11)}
  required={(day) => (day.getDay() % 6 === 0 ? 2 : 4)}
  hoursLimit={80}
/>
```

## Props

### ShiftRoster

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `people` (required) | `RosterPerson[]` |  | Rows: { id, name, role?, maxHours? }. |
| `value` | `Record<string, string>` |  | Shift codes by rosterKey(personId, day). Controlled. |
| `defaultValue` | `Record<string, string>` | `{}` | Uncontrolled starting map. |
| `onChange` | `(value, change: { keys: string[]; code: string \| null }) => void` |  | The whole next map, plus the keys touched and the code set (null when cleared). |
| `codes` | `ShiftCode[]` | `defaultShiftCodes` | { code, label, hours, pattern, key, staffs }. Defaults: D, S, N, Tr, Lv, Off. |
| `start` | `Date` |  | First day shown. Controlled. |
| `defaultStart` | `Date` | `Monday of this week` | First day shown at mount. |
| `onStartChange` | `(start: Date) => void` |  | Called by week navigation and Page Up / Page Down. |
| `days` | `number` | `14` | Days shown. |
| `required` | `number \| (day: Date) => number` |  | People needed on shift each day. Adds the sticky coverage row. |
| `hoursLimit` | `number` |  | Hours per person across the visible days before the total is flagged. |
| `today` | `Date` |  | Overrides the clock for the today marker. |
| `locale` | `string` | `"en-GB"` | Weekday and date names. |
| `readOnly` | `boolean` | `false` | Navigable but not editable. |
| `label` | `string` | `"Shift roster"` | The grid's accessible name. |
| `legend` | `boolean` | `true` | Show the key to the codes under the grid. |
| `container` | `HTMLElement \| RefObject` |  | Where the assign menu portals to. |

### rosterKey

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(personId, day)` | `string` |  | The map key for one person's day: "okafor:2026-05-12". |

## Behavior

- Click a cell for the assign menu, or type a code's key on the focused cell. With a range selected, the key, the menu and Delete apply to all of it.
- Drag from a cell that holds a shift to paint it across the range on release; dragging from an empty cell only selects. Touch scrolls instead and assigns by tap.
- Each code has its own texture (solid, hatch, inverse, dots, dashed outline, plain), so the roster reads without color and in print.
- Coverage counts only codes marked staffs; a shortfall shows a triangle and the numbers. Hours total the visible days and flag past the limit.
- The name column and the day header stay put while the grid scrolls; the name column narrows under 640px.

## Motion

- The assign menu grows from its cell in 150ms on the expo ease-out and leaves in 100ms.
- A code set with the pointer pops in over 100ms from 0.9 scale; typed codes and arrow moves are instant.
- Reduced motion drops the pop and the menu scale.

## Accessibility

- role="grid" with row and column headers and one tab stop. Each cell reads "R. Okafor, Tuesday 12 May, Night shift".
- Arrows move, Shift+arrows extend, Home/End and Ctrl+Home/End jump, Page Up/Down change week, Enter, Space or F2 open the menu, Delete clears, Escape drops the range.
- Every change is announced in a polite status region. Coverage cells read "3 of 4 required, short by 1"; hours read the overage.
