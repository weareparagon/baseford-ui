# Cascader

Nested columns that grow in beside each other, with search across every path.

```bash
npx shadcn@latest add weareparagon/baseford-ui/cascader
```

Source: [components/ui/cascader.tsx](../components/ui/cascader.tsx)

## Usage

```tsx
import { Cascader } from "@/components/ui/cascader";

<label htmlFor="location">Work order location</label>
<Cascader
  id="location"
  options={sites}
  levels={["Site", "Hall", "Row"]}
  defaultValue={["northfield", "nf-h2", "nf-h2-f"]}
  searchable
/>
```

## Props

### Cascader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `CascaderOption[]` |  | The tree. Each option has value, label, and optional hint, disabled and children. |
| `value` | `string[]` |  | The chosen path of values, root first. Use with onValueChange. |
| `defaultValue` | `string[]` | `[]` | The starting path when uncontrolled. |
| `onValueChange` | `(path: string[], options: CascaderOption[]) => void` |  | Called with the new path and the option objects along it. |
| `levels` | `string[]` |  | A name per column. Shown as column headers and used as each list's accessible label. |
| `searchable` | `boolean` | `false` | Adds a field that finds any selectable path by any of its labels, accents ignored. |
| `searchPlaceholder` | `string` | `"Search"` | Placeholder and accessible name of the search field. |
| `selectParents` | `boolean` | `false` | A parent can be the answer. Pressing it chooses it and opens its column; Enter chooses and closes. |
| `expandOn` | `"click" \| "hover"` | `"click"` | Also open a parent's column on hover, after a 110ms intent delay. |
| `placeholder` | `string` | `"Choose…"` | Shown in the trigger when nothing is chosen. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px trigger. |
| `invalid` | `boolean` | `false` | Danger border and aria-invalid on the trigger. |
| `name` | `string` |  | Submits the chosen path joined with a slash in a hidden input. |
| `open` | `boolean` |  | Controlled open state, with onOpenChange and defaultOpen. |

### resolveCascaderPath

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(options, path)` | `(CascaderOption[], string[]) => CascaderOption[]` |  | The option objects along a path. Stops at the first value that doesn't resolve. |

## Behavior

- Every column is as tall as the longest list in the tree (capped at eight rows), so opening a longer column never makes the popup jump.
- Each open starts from the committed answer. Browsing can run ahead of it, and closing without choosing leaves the value untouched.
- In the trigger the ancestors truncate first and the chosen leaf stays readable: Europe / Bosnia and Herz… / Sarajevo.
- Below 640px the columns stack into one panel with a back button, sliding in the direction of travel.
- Search matches any label on the path, ignores accents (Montreal finds Montréal), and skips disabled leaves. The first Escape clears the search, the second closes.

## Motion

- A new column grows its width from 0 to 184px in 240ms on the expo ease-out while its rows slide 8px in from the parent, so the popup's edge moves with it rather than snapping.
- The highlight on the open parent springs between siblings (snappy spring); the chosen path in the trigger slides up 6px with a 2px blur that clears, 220ms, and the endpoint's check draws in 280ms.
- Keyboard moves render on the same frame with no width or slide animation. Reduced motion keeps 150ms fades and drops width, travel, blur and the spring.

## Accessibility

- The trigger is a native button labeled by your label element; its text reads the whole path with separators hidden.
- Each column is a listbox named by its level. Up and Down move, Home and End jump, Right or Enter opens a parent, Left goes back, typing jumps by first letters, Escape closes and focus returns to the trigger.
- Search is a combobox with aria-activedescendant over the results, and a polite status announces the match count.
