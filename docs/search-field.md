# Search Field

Search box whose shortcut hint turns into a clear, with a patient spinner.

```bash
npx shadcn@latest add weareparagon/baseford-ui/search-field
```

Source: [components/ui/search-field.tsx](../components/ui/search-field.tsx)

## Usage

```tsx
import { SearchField } from "@/components/ui/search-field";

<SearchField
  placeholder="Search work orders"
  value={query}
  onValueChange={setQuery}
  loading={isFetching}
/>

// Folds into a square icon button in a toolbar.
<SearchField collapsible shortcut={false} size="sm" aria-label="Search site log" />
```

## Props

### SearchField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The query, when controlled. Pair with onValueChange. |
| `defaultValue` | `string` | `""` | The starting query, when uncontrolled. |
| `onValueChange` | `(value: string) => void` |  | Called on every edit, on clear and when Escape empties the field. |
| `onSearch` | `(query: string) => void` |  | Called with the query when Enter is pressed. |
| `loading` | `boolean` | `false` | Swaps the magnifier for a spinner, after 150ms and for at least 300ms. Sets aria-busy. |
| `shortcut` | `string \| false` | `"mod+k"` | "mod+k" is ⌘K on Mac and Ctrl K elsewhere; a single key like "/" never fires while typing. Shown as a keycap while empty. |
| `collapsible` | `boolean` | `false` | Starts as a square icon button, springs open to the width of its container and folds back when it loses focus empty. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |
| `placeholder` | `string` | `"Search"` | Also the accessible name when no aria-label is given. |
| `className` | `string` |  | Classes for the box. Cap a collapsible field's open width with max-w-*. |
| `inputClassName` | `string` |  | Classes for the input. |

### useDelayedBusy

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `busy` (required) | `boolean` |  | The raw loading flag. Returns whether to show the indicator. |
| `options` | `{ delay?: number; min?: number }` | `{ delay: 150, min: 300 }` | Wait before showing; minimum time shown once visible. |

## Behavior

- Escape empties the field and keeps focus; a second Escape lets go. The first one stops propagating, so a dialog around the field stays open while you clear it.
- The shortcut keycap and the clear button share one slot: the hint says how to get here, and turns into the way to start over once there is text. Neither moves the text.
- The spinner waits 150ms before replacing the magnifier and stays at least 300ms, so fast results never flash an indicator and slow ones never flicker.
- The single-key shortcut is ignored while any input, textarea or editable region has focus; the ⌘K form works everywhere and selects the existing query so typing replaces it.

## Motion

- Magnifier and spinner swap in place on the pop spring (600/30) from scale 0.5 with a 2px blur.
- Hint and clear cross over in 200ms on the expo ease-out, leaving in 100ms.
- The collapsible variant springs open on the snappy spring (520/38) when pressed, but opens on the same frame from the keyboard shortcut, because keyboard actions shouldn't wait for an animation.
- Reduced motion keeps opacity changes and opens the collapsible field instantly.

## Accessibility

- A native type=search input via Base UI Input, named by aria-label or its placeholder, with enterkeyhint=search for phone keyboards.
- While folded, the square is a button named after the field with aria-expanded=false; the hidden input is out of the Tab order until it opens.
- The clear button is labeled Clear search and kept out of the Tab order, since Escape does the same. aria-busy marks the field while loading.
