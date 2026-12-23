# Tree Table

Hierarchical rows in a real treegrid with roll-ups, lazy children and cascading selection.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tree-table
```

Source: [components/ui/tree-table.tsx](../components/ui/tree-table.tsx)

## Usage

```tsx
import { TreeTable, type TreeTableColumn } from "@/components/ui/tree-table";

type Part = { id: string; name: string; pn: string; qty: number; unit?: number; parts?: Part[] };

const columns: TreeTableColumn<Part>[] = [
  { key: "name", header: "Item" },
  { key: "pn", header: "Part no.", width: 124 },
  { key: "qty", header: "Qty", numeric: true, width: 56 },
  {
    key: "ext",
    header: "Ext. cost",
    numeric: true,
    value: (r) => (r.unit == null ? null : r.qty * r.unit),
    rollup: "sum",
    format: (n) => usd.format(n),
  },
];

<TreeTable
  caption="Bill of materials"
  columns={columns}
  rows={bom}
  getRowId={(r) => r.id}
  getChildren={(r) => r.parts}
  defaultExpanded={["1"]}
  selectable
/>
```

## Props

### TreeTable

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `TreeTableColumn<T>[]` |  | The first column is the tree column and gets the indent and chevron. |
| `rows` (required) | `T[]` |  | The top-level rows. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id per row, unique across the whole tree. |
| `getChildren` (required) | `(row: T) => T[] \| undefined` |  | A row's children. undefined is a leaf; an empty array is an empty branch. |
| `hasChildren` | `(row: T) => boolean` |  | True for a branch whose children come from loadChildren the first time it opens. |
| `loadChildren` | `(row: T) => Promise<T[]>` |  | Fetches lazy children. A loading row shows meanwhile; a rejection shows a row with Try again. |
| `getRowLabel` | `(row: T) => string` |  | Names a row for its checkbox and chevron. Defaults to the id. |
| `caption` (required) | `string` |  | Names the table for assistive tech. |
| `expanded` | `string[]` |  | Controlled ids of open branches. |
| `defaultExpanded` | `string[]` | `[]` | Branches open on first render. |
| `onExpandedChange` | `(ids: string[]) => void` |  | Called when a branch opens or closes, or a level button is pressed. |
| `selectable` | `boolean` | `false` | Adds the checkbox column and Space to select. |
| `selected` | `string[]` |  | Controlled selection: leaf ids, in tree order. Parents are derived. |
| `defaultSelected` | `string[]` | `[]` | Leaves selected on first render. |
| `onSelectedChange` | `(ids: string[]) => void` |  | Called with the new leaf ids. |
| `controls` | `boolean` | `true` | The expand-all, collapse-all and level buttons, with a row count. |
| `animateLimit` | `number` | `40` | Opening or closing more rows than this at once is instant. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `minWidth` | `number` |  | Below this the table scrolls sideways instead of crushing its columns. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown when there are no rows. |

### TreeTableColumn

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `key` (required) | `string` |  | Unique per table, and the default field read from each row. |
| `header` (required) | `ReactNode` |  | Column heading. |
| `cell` | `(row: T) => ReactNode` |  | What the cell shows. Defaults to row[key], or the formatted value. |
| `numeric` | `boolean` |  | Right-aligned tabular figures. |
| `width` | `number \| string` |  | CSS width of the column. |
| `value` | `(row: T) => number \| null` |  | The number behind the cell, for roll-ups. |
| `rollup` | `"sum" \| "avg" \| "min" \| "max" \| (values: number[]) => number \| null` |  | Parents show this aggregate of their leaf descendants, in a quieter tone. |
| `format` | `(value: number) => ReactNode` |  | Formats rolled-up numbers and leaf values. |

### expandToLevel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(rows, getChildren, getRowId, level?)` | `string[]` |  | Ids of every branch above a depth, to pass as expanded. No level means everything. |

## Behavior

- Roll-ups are computed over the whole loaded tree, open or not, from leaf values only, so a parent's figure never changes when you fold it. A lazy branch counts its own value until its children arrive.
- Selecting a parent selects every leaf under it; a parent reads checked, mixed or empty from its leaves. A selected lazy branch hands its selection to its children when they load.
- Expand all opens what is loaded and never triggers a mass fetch. The level buttons collapse to a depth in one step.
- Cell content is single-line and truncates; the row height is fixed, which is what lets rows animate and keeps 500 rows cheap (no per-row animation library, one flat list).

## Motion

- Rows revealed by a click grow from zero height with opacity over 150ms on the expo ease-out; collapsing rows shrink the same way and are removed after 160ms. The chevron turns in 150ms.
- More than animateLimit rows at once, anything from the keyboard, and the level buttons are instant.
- Reduced motion: rows appear and disappear at once and the chevron snaps.

## Accessibility

- role="treegrid" with rows carrying aria-level, aria-posinset, aria-setsize, aria-expanded and aria-selected; the first cell is the row header.
- One tab stop on the rows. Up and Down move, Right opens a branch then steps into it, Left closes it then steps to the parent, Home and End jump, Enter toggles a branch, Space toggles selection.
- Chevrons and row checkboxes are labelled buttons out of the tab order, for pointer and touch; select-all keeps its own tab stop with a real mixed state.
- The loading row is a status region and the branch is aria-busy while its children load.
