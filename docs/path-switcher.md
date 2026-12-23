# Path Switcher

Team / project breadcrumb where every step is a searchable switcher that eases.

```bash
npx shadcn@latest add weareparagon/baseford-ui/path-switcher
```

Source: [components/ui/path-switcher.tsx](../components/ui/path-switcher.tsx)

## Usage

```tsx
import { PathSegment, PathSwitcher } from "@/components/ui/path-switcher";

<PathSwitcher>
  <PathSegment label="Site" items={sites} value={siteId} onValueChange={setSiteId} href={`/${siteId}`} />
  <PathSegment
    label="Machine"
    items={machines}
    value={machineId}
    onValueChange={setMachineId}
    loading={machinesLoading}
    onCreate={(name) => addMachine(name)}
  />
</PathSwitcher>
```

## Props

### PathSwitcher

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `PathSegment[]` |  | The steps, left to right. Slashes are drawn between them. |
| `aria-label` | `string` | `"Location"` | Names the navigation landmark. |

### PathSegment

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the step is (“Team”). Names the switcher, its search and its list. |
| `items` (required) | `PathItem[]` |  | { id, name, meta?, icon?, disabled? }. meta sits right-aligned in the list. |
| `value` | `string \| null` |  | The chosen id. Pair with onValueChange to control it. |
| `defaultValue` | `string \| null` | `null` | The starting id when uncontrolled. |
| `onValueChange` | `(id: string, item: PathItem) => void` |  | Called when another item is chosen. |
| `href` | `string` |  | Makes the name a link to this scope; a separate chevron button opens the switcher. |
| `placeholder` | `string` | `"Select a {label}"` | Shown when nothing is chosen. |
| `loading` | `boolean` | `false` | The name becomes a skeleton and the list shows placeholder rows while items load. |
| `onCreate` | `(name: string) => void` |  | Adds a create row, prefilled with the search. |
| `maxWidth` | `number` | `180` | Pixels the name may grow to before it truncates. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Portal container. Defaults to document.body. |

## Behavior

- Each name eases to its new width instead of snapping, so the slash and every step after it slide over rather than jump when a scope changes.
- Out of room, the deepest step truncates first and its parents give way far less; the full name is always in the list and the accessible label.
- A loading step keeps its place with a skeleton the width of a short name, and its list shows three placeholder rows rather than an empty state.
- Search filters as you type, distinguishes “No project matches ‘x’” from “No projects yet”, and offers to create the typed name unless it already exists.

## Motion

- Names roll 8px in the direction of travel through the list with a 2px blur that clears, 260ms on the expo ease-out; the width follows on the snappy spring (520 / 38).
- The popup grows from the segment (scale 0.96, 4px) in 180ms and closes in 120ms; one highlight glides between rows on the follow spring and jumps for keys.
- Reduced motion swaps the roll for a 120ms fade and sets widths instantly; skeletons stop pulsing.

## Accessibility

- A nav landmark with an ordered list; decorative slashes are hidden from assistive tech.
- Each switcher is a combobox trigger named “Site: Plant 2. Switch site” (or “Switch site” beside a link), opening a listbox with its search focused.
- Arrows move, Enter chooses, Escape closes and returns focus to the segment; the loading list is a status region labeled “Loading projects”.
