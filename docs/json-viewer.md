# JSON Viewer

Folding JSON tree with search that unfolds to every match, and copyable paths.

```bash
npx shadcn@latest add weareparagon/baseford-ui/json-viewer
```

Source: [components/ui/json-viewer.tsx](../components/ui/json-viewer.tsx)

## Usage

```tsx
import { JsonViewer } from "@/components/ui/json-viewer";

<JsonViewer data={event.payload} label="Alarm event" />

// Control what's open, e.g. to remember it per event.
<JsonViewer
  data={response}
  expanded={open}
  onExpandedChange={setOpen}
  onCopied={(text, what) => toast(`Copied ${what}`)}
/>
```

## Props

### JsonViewer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `unknown` |  | Any JSON value: an object, an array or a primitive. A top-level object or array shows its children as the first level. |
| `defaultExpandDepth` | `number` | `2` | How many levels start open when defaultExpanded isn't given. |
| `expanded` | `string[]` |  | Open node paths (controlled), written as code: user.roles, items[0], headers["content-type"]. |
| `defaultExpanded` | `string[]` |  | Open node paths to start with (uncontrolled). |
| `onExpandedChange` | `(paths: string[]) => void` |  | Called with every open path after a fold, unfold, expand-all or search. |
| `searchable` | `boolean` | `true` | Shows the search field. Press / in the tree to jump to it. |
| `label` | `string` | `"JSON"` | Names the tree and the search field for screen readers. |
| `maxHeight` | `number \| string` | `340` | Height before the tree scrolls inside itself. |
| `pageSize` | `number` | `100` | Arrays and objects longer than this render in pages, with a row that shows the next page. |
| `loading` | `boolean` | `false` | Skeleton rows in the tree's shape, and aria-busy, while the value loads. |
| `onCopied` | `(text: string, what: "path" \| "value") => void` |  | Called with what reached the clipboard. |

## Behavior

- Searching matches keys and values, unfolds every match's ancestors, and walks the matches with Enter and Shift+Enter; the current one is inverted, the rest tinted.
- A folded node shows a one-line preview (its keys, or its first values) and a count, so you can find the right branch without opening each one.
- A long value that's cut off wraps in place when pressed, and folds back on a second press. Strings are shown JSON-escaped, so a newline reads as \n instead of breaking the row.
- Copy value gives strings raw and everything else as indented JSON; copy path gives the path as you'd write it in code. The footer always shows the active row's path.
- Huge arrays render 100 at a time behind a Show more row, so a 10,000-item response opens instantly.

## Motion

- Pointer folds animate height on the in-out curve, 220ms open and 150ms closed, and the chevron turns 90° in 200ms. Folds from the keyboard or a search land on the same frame.
- The indent guide under the active branch brightens one step in 150ms, so the scope you're in is visible at a glance.
- Copy actions swap to a tick on the pop spring and draw it in 280ms. Reduced motion keeps short fades and drops height, scale, blur and the draw.

## Accessibility

- A tree with treeitems, levels, set sizes and expanded state. One tab stop; aria-activedescendant follows the active row and each item is named by its own row, not its children.
- Arrows move and fold, Home and End jump, Enter toggles, * opens siblings, C copies the value, P copies the path, and / focuses search.
- A polite live region announces each copy with its path, and the search count announces as it changes.
