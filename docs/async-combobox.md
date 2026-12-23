# Async Combobox

Remote search that debounces, aborts stale requests and never jolts the list.

```bash
npx shadcn@latest add weareparagon/baseford-ui/async-combobox
```

Source: [components/ui/async-combobox.tsx](../components/ui/async-combobox.tsx)

## Usage

```tsx
import { AsyncCombobox } from "@/components/ui/async-combobox";

<AsyncCombobox
  label="Part"
  noun="parts"
  search={(q, { signal }) =>
    fetch(`/api/parts?q=${encodeURIComponent(q)}`, { signal }).then((r) => r.json())
  }
  getKey={(part) => part.partNumber}
  getLabel={(part) => part.name}
/>
```

## Props

### AsyncCombobox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `search` (required) | `(query, { signal }) => Promise<T[]>` |  | Fetches results for a query. Pass the signal to fetch so abandoned requests are canceled. |
| `getKey` (required) | `(item: T) => string` |  | A stable id for each result. |
| `getLabel` (required) | `(item: T) => string` |  | The text written into the input when chosen. |
| `renderItem` | `(item: T, query: string) => ReactNode` |  | Row contents. Use the exported Highlight to mark the match. |
| `value` | `T \| null` |  | The chosen item, when controlled. |
| `defaultValue` | `T \| null` | `null` | The initial item, when uncontrolled. |
| `onValueChange` | `(item: T \| null) => void` |  | Called on choose and clear. |
| `suggestions` | `T[]` | `[]` | Rows shown before anything is typed: recent or popular items. |
| `suggestionsLabel` | `string` | `"Suggested"` | Status line above the suggestions. |
| `debounce` | `number` | `250` | Milliseconds of quiet typing before a request is sent. |
| `minQueryLength` | `number` | `1` | Shorter queries don't search. |
| `label` | `ReactNode` |  | Visible label tied to the input. Without one, pass aria-label. |
| `placeholder` | `string` | `"Search…"` | Shown in the empty input. |
| `noun` | `string` | `"results"` | Plural noun for the empty and error states. |
| `disabled` | `boolean` | `false` | Dims the field and ignores input. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the popup. Defaults to document.body. |

### useAsyncSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `search` (required) | `(query, { signal }) => Promise<T[]>` |  | The same fetcher, headless. Returns { status, results, query, error, run, retry, reset }. |
| `debounce` | `number` | `250` | Delay before each request. |
| `minQueryLength` | `number` | `1` | Below this, run() goes idle instead of searching. |

### Highlight

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` (required) | `string` |  | The text to render. |
| `query` (required) | `string` |  | The run to mark, matched ignoring case and accents. |

## Behavior

- Each keystroke restarts the debounce and aborts the request in flight; an answer that arrives for an old query is dropped, so results never go backwards.
- While a new search runs, the rows already on screen stay put at 60% opacity until the answer replaces them. Only a first search with nothing to show gets skeleton rows.
- Counts, “Searching for…” and failures change in a fixed status line above the rows, so the list never shifts to make room for them.
- A failure keeps the query and offers Try again, as a button and as Enter in the input. Closing without choosing puts the chosen label back and cancels any search.

## Motion

- The body eases to each new height in 220ms on the in-out curve, so three results becoming one reads as a resize, not a jump.
- The spinner replaces the search glyph in place on the pop spring, only after 150ms of waiting and for at least 300ms once shown, so fast answers never flash it.
- The highlight glides after the pointer and jumps on arrow keys and new results. Reduced motion drops the resize, glide and scale; fades stay.

## Accessibility

- Base UI's combobox: the input has role combobox, results are a listbox, and aria-busy is set while searching.
- The status line is a polite live region, so “3 results”, “Searching…” and “Search failed” are announced as they change.
- Only visible rows are in the collection, so arrows never land on a hidden or stale row.
