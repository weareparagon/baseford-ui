# Search Dialog

Async search with filter counts that roll, a live preview and stale-safe loading.

```bash
npx shadcn@latest add weareparagon/baseford-ui/search-dialog
```

Source: [components/ui/search-dialog.tsx](../components/ui/search-dialog.tsx)

## Usage

```tsx
import { SearchDialog } from "@/components/ui/search-dialog";


<SearchDialog
  search={(q, { signal }) => fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal }).then((r) => r.json())}
  filters={[
    { value: "docs", label: "Procedures" },
    { value: "issues", label: "Anomalies" },
  ]}
  onSelect={(result) => router.push(result.href)}
>
  <CommandPaletteTrigger label="Search…" shortcut="/" />
</SearchDialog>
```

## Props

### SearchDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `search` (required) | `(query, { signal }) => Promise<SearchResult[]>` |  | Runs after the debounce. A newer query aborts the older request through the signal. |
| `filters` | `{ value, label }[]` | `[]` | Tabs after All. A result's kind picks its tab, and its group in All. |
| `allLabel` | `string` | `"All"` | Label of the first tab. |
| `onSelect` | `(result, query) => void` |  | Enter, a click, or Open in the preview. |
| `renderPreview` | `(result, query) => ReactNode` |  | Replace the default preview (title, excerpt with marks, meta, Open and Copy link). |
| `recent` | `string[]` |  | Controlled recent queries, newest first. |
| `defaultRecent` | `string[]` | `[]` | Uncontrolled starting recents. |
| `onRecentChange` | `(queries: string[]) => void` |  | Persist recents. |
| `debounce` | `number` | `150` | Milliseconds of quiet typing before searching. |
| `hotkey` | `string \| false` | `"/"` | Opens it. Never fires from inside a field. |
| `hotkeyTarget` | `RefObject<HTMLElement>` |  | Scope the hotkey to an element. |
| `placeholder` | `string` | `"Search…"` | Placeholder and accessible name. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open) => void` |  | Controlled or uncontrolled open state. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Render inside this element instead of the body. |

### SearchResult

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id / title / kind` (required) | `string` |  | Identity, the row's title, and the filter it belongs to. |
| `subtitle` | `string` |  | Second line of the row: a path, a status, a role. |
| `icon` | `ReactNode` |  | 16px icon. |
| `excerpt` | `string` |  | Preview body. Every word of the query is marked. |
| `meta` | `[label, value][]` |  | Detail rows in the preview. |
| `href` | `string` |  | Turns on Copy link in the preview. |

### useSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(search, query, debounce)` | `{ results, for, loading, error, retry }` |  | The request lifecycle alone: debounce, abort, keep-while-refreshing, failure and retry. |

## Behavior

- The first search shows skeleton rows shaped like results, only after 150ms; later searches keep the current results on screen, dimmed, with a spinner in the field.
- A failed search with results already showing keeps them and says so in a slim bar with Try again; with nothing to show, the message and Try again sit in the list.
- Filtered to nothing while another filter has hits, the empty state offers "See 2 in Docs" instead of a dead end.
- With an empty field, recent searches appear; Enter runs one again, and ⇧⌫ or the × forgets it.
- Typing while a filter tab has focus sends focus back to the field with the keystroke.

## Motion

- Filter counts roll with NumberFlow as results land; the tab pill slides between tabs in 220ms on the in-out quart curve.
- Arrow keys swap the preview on the same frame; a pointer sweep fades it in over 140ms so it doesn't strobe. The row highlight glides after the pointer and jumps for keys.
- Opened by its key it appears instantly; from the pointer it settles from 0.98 in 180ms. Reduced motion drops the travel, the pill slide and the rolling digits.

## Accessibility

- A modal dialog with a combobox input, a tablist labeled Filter results (arrow keys switch and apply), a listbox of results and a Preview complementary region.
- Tab moves from the field to the filters to the preview's actions. A polite status announces Searching…, the result count, or the error.
- The highlighted result is conveyed by aria-activedescendant, so focus never leaves the field while browsing.
