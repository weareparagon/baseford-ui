# Grouped Table

A flat table grouped by any column, with sticky group headers, aggregates and totals.

```bash
npx shadcn@latest add weareparagon/baseford-ui/grouped-table
```

Source: [components/ui/grouped-table.tsx](../components/ui/grouped-table.tsx)

## Usage

```tsx
import { GroupedTable, type GroupedColumn } from "@/components/ui/grouped-table";

const columns: GroupedColumn<Request>[] = [
  { key: "id", header: "Request", width: 104 },
  { key: "item", header: "Item" },
  { key: "center", header: "Cost center", groupable: true },
  { key: "status", header: "Status", groupable: true },
  { key: "amount", header: "Amount", numeric: true, aggregate: "sum", format: (n) => usd.format(n) },
];

<GroupedTable
  caption="Purchase requests"
  columns={columns}
  rows={requests}
  getRowId={(r) => r.id}
  defaultGroupBy="center"
  storageKey="purchase-requests"
  noun={{ one: "request", other: "requests" }}
/>
```

## Props

### GroupedTable

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `GroupedColumn<T>[]` |  | Column definitions, including which can be grouped by and what they aggregate. |
| `rows` (required) | `T[]` |  | The flat data. |
| `getRowId` (required) | `(row: T) => string` |  | A stable id per row. |
| `caption` (required) | `string` |  | Names the table for assistive tech. The current grouping is appended. |
| `groupBy` | `string \| null` |  | Controlled key of the grouped column. null is a flat table. |
| `defaultGroupBy` | `string \| null` | `null` | Initial grouping when uncontrolled. |
| `onGroupByChange` | `(key: string \| null) => void` |  | Called when the group-by menu changes. |
| `collapsed` | `string[]` |  | Controlled collapsed groups, as "column:value" keys. |
| `defaultCollapsed` | `string[]` | `[]` | Groups collapsed on first render. |
| `onCollapsedChange` | `(keys: string[]) => void` |  | Called when a group opens or closes. |
| `storageKey` | `string` |  | Remember the grouping and collapsed groups in localStorage under this key. |
| `sort` | `{ column: string; direction: "asc" \| "desc" } \| null` |  | Controlled sort. |
| `defaultSort` | `GroupedSort` | `null` | Initial sort. |
| `onSortChange` | `(sort: GroupedSort) => void` |  | Called when a header is pressed. |
| `hideGroupedColumn` | `boolean` | `true` | Drop the grouped column from the table, since every header already states it. |
| `totals` | `boolean` |  | The sticky footer with aggregates over every row. On by default when any column aggregates. |
| `controls` | `boolean` | `true` | The group-by menu, expand and collapse buttons and the count. |
| `noun` | `{ one: string; other: string }` | `{ one: "row", other: "rows" }` | The word used in counts. |
| `emptyGroupLabel` | `string` | `"None"` | What the group of rows with no value is called. It always sorts last. |
| `animateLimit` | `number` | `40` | Groups with more rows than this open and close instantly. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `minWidth` | `number` |  | Below this the table scrolls sideways. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown when there are no rows. |

### GroupedColumn

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `key` (required) | `string` |  | Unique per table, and the default field read from each row. |
| `header` (required) | `ReactNode` |  | Column heading. |
| `label` | `string` |  | Plain words for the menu and announcements when header isn't a string. |
| `cell` | `(row: T) => ReactNode` |  | What the cell shows. Defaults to row[key]. |
| `numeric` | `boolean` |  | Right-aligned tabular figures; first press sorts high to low. |
| `width` | `number \| string` |  | CSS width. Columns without one share what is left and truncate. |
| `sortable` | `boolean` | `true` | Set false for columns that make no sense to sort. |
| `sortValue` | `(row: T) => string \| number \| boolean \| Date \| null` |  | What the column sorts by when it differs from what it shows. |
| `value` | `(row: T) => number \| null` |  | The number behind the cell for built-in aggregates. Defaults to Number(row[key]). |
| `aggregate` | `"sum" \| "avg" \| "min" \| "max" \| "count" \| (rows: T[]) => ReactNode` |  | Shown in each group header and the totals footer. |
| `format` | `(value: number) => ReactNode` |  | Formats an aggregated number. |
| `groupable` | `boolean` |  | Offer the column in the group-by menu. |
| `groupValue` | `(row: T) => string` |  | The group a row falls in. Defaults to String(row[key]). |
| `groupLabel` | `(value: string, rows: T[]) => ReactNode` |  | How a group's value reads in its header. |

### useGroupedRows

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(rows, columns, groupBy, sort)` | `{ groups, totals }` |  | The sorting, grouping and aggregation on its own, for a custom layout or an export. |

## Behavior

- One sort does two jobs: rows sort within their group, and the groups order by their aggregate for that column when it has one. Sorting the grouped column itself orders the groups. Ties keep their order and empty values sink.
- Each group is its own tbody whose header sticks beneath the table header while its rows scroll past, then gives way to the next group's.
- Collapsed groups are stored as column:value keys, so switching the grouping and back restores what was folded. With storageKey that survives a reload, read after hydration and ignored when storage is blocked.
- A header's label cell spans up to the first aggregating column, so aggregates always sit under their own column heading.

## Motion

- A group's rows fold to zero height with opacity over 150ms on the expo ease-out, and grow back the same way; the chevron turns in 150ms. Groups above animateLimit, and anything from the keyboard, are instant.
- The sort arrow turns over instead of swapping icons, 150ms.
- Reduced motion: rows appear and disappear at once and the arrow and chevron snap.

## Accessibility

- A real table: each group is a tbody with a rowgroup header cell, the totals row is a tfoot with a row header, and sorted headers carry aria-sort.
- Group toggles are buttons with aria-expanded and aria-controls. Right opens, Left closes, Up and Down step between group headers.
- Grouping and sorting changes are announced in a polite live region, including when groups were reordered to match.
