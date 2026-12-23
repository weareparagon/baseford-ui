# Tree View

A file tree that opens by height, lights its branch and types ahead.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tree-view
```

Source: [components/ui/tree-view.tsx](../components/ui/tree-view.tsx)

## Usage

```tsx
import { TreeView } from "@/components/ui/tree-view";

<TreeView
  aria-label="Files"
  items={[
    { id: "src", label: "src", children: [{ id: "src/server.ts", label: "server.ts" }] },
    { id: "vendor", label: "vendor", hasChildren: true },
    { id: "README.md", label: "README.md", meta: "4 KB" },
  ]}
  defaultExpanded={["src"]}
  loadChildren={(node) => fetch(`/api/tree/${node.id}`).then((r) => r.json())}
  onAction={(node) => openFile(node.id)}
/>
```

## Props

### TreeView

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `TreeNode[]` |  | Nodes with id, label, and optional icon, children, hasChildren, disabled and meta. An empty children array is an empty folder. |
| `expanded` | `string[]` |  | Open folder ids, controlled with onExpandedChange. |
| `defaultExpanded` | `string[]` | `[]` | Folders open at first render. |
| `onExpandedChange` | `(ids: string[]) => void` |  | Called when folders open or close. |
| `selected` | `string[]` |  | Selected ids, controlled with onSelectedChange. |
| `defaultSelected` | `string[]` | `[]` | Selection at first render. |
| `onSelectedChange` | `(ids: string[]) => void` |  | Called when the selection changes. |
| `selectionMode` | `"single" \| "multiple" \| "none"` | `"single"` | Multiple adds ⌘/Ctrl-click, Shift-click ranges, Space to toggle, Shift+arrows and ⌘A. |
| `selectionFollowsFocus` | `boolean` | `false` | In single mode, arrow keys move the selection with focus. |
| `expandOnClick` | `boolean` | `true` | Clicking a folder's row also toggles it. The chevron always does. |
| `onAction` | `(node: TreeNode) => void` |  | Enter or double-click on a leaf: open the file. |
| `loadChildren` | `(node: TreeNode) => Promise<TreeNode[]>` |  | Loads a hasChildren node's children the first time it opens, with loading, empty and retryable error rows. |
| `indentGuides` | `boolean` | `true` | Hairlines under open folders; the branch holding the selection draws brighter. |

## Behavior

- The tree is flattened to its visible rows, so keyboard order, the hover highlight and the open/close animation all work on one list, and the structure is ready to virtualize.
- Folders that load lazily show a skeleton row, then their children; a failure marks the folder “Couldn’t load” with a Try again row, and Right arrow retries.
- Folding away the row that had focus hands focus to its nearest visible ancestor instead of losing it.
- Long names truncate; the right-hand meta (a size, a git status) never wraps under them.

## Motion

- Rows open and close by height, 200ms on the expo ease-out (150ms closing), so everything below slides rather than jumps; the chevron turns 90° in 180ms.
- One hover wash glides between rows on the follow spring (650/45) and fades out when the pointer leaves.
- Anything done from the keyboard (arrows, Right to open, typeahead) renders on the same frame. Reduced motion opens rows instantly with a 120ms fade.

## Accessibility

- role="tree" with treeitems carrying aria-level, aria-setsize, aria-posinset, aria-expanded and aria-selected; one roving tab stop.
- The full APG keyboard: ↑↓ move, → opens or enters, ← closes or climbs, Home/End, Enter opens files and toggles folders, * opens every sibling, and typing jumps by name.
- Loading, results and failures are announced in a polite live region; status rows are hidden from assistive tech because the folder already carries aria-busy.
