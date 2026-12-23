# Table Pagination

Rows per page, rolling range, jump to page, and rows that crossfade the way you paged.

```bash
npx shadcn@latest add weareparagon/baseford-ui/table-pagination
```

Source: [components/ui/table-pagination.tsx](../components/ui/table-pagination.tsx)

## Usage

```tsx
import { TablePagination, TablePageTransition } from "@/components/ui/table-pagination";

<table>
  <thead>…</thead>
  <TablePageTransition page={page}>
    {rows.map((row) => <tr key={row.id}>…</tr>)}
  </TablePageTransition>
</table>

<TablePagination
  total={243}
  page={page}
  onPageChange={setPage}
  pageSize={pageSize}
  onPageSizeChange={setPageSize}
  busy={isFetching}
/>
```

## Props

### TablePagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `total` | `number` |  | Total rows. Leave it out for cursor pagination: the range shows without “of”, and Last and the page field hide. |
| `page / defaultPage` | `number` | `1` | Current page, 1-based. Out-of-range values read as the nearest real page. |
| `onPageChange` | `(page: number) => void` |  | Called from the buttons, the page field and page-size changes. |
| `pageSize / defaultPageSize` | `number` | `25` | Rows per page. |
| `onPageSizeChange` | `(size: number) => void` |  | Called when a size is picked. The page also moves so the first visible row stays on screen. |
| `pageSizes` | `number[]` | `[10, 25, 50, 100]` | Sizes offered. An empty array hides the picker. |
| `hasNextPage` | `boolean` |  | Without a total, whether Next is enabled. |
| `busy` | `boolean` | `false` | The requested page is loading; the button that asked shows a spinner. |
| `itemLabel` | `string` | `"rows"` | Plural noun for the empty state and announcements. |
| `edges` | `boolean` | `true` | Show First and Last page buttons (hidden on narrow footers). |

### TablePageTransition

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` (required) | `number` |  | Key for the current page; direction comes from whether it went up or down. |
| `as` | `"tbody" \| "div"` | `"tbody"` | A tbody for real tables, a div for grid tables. |

### useTablePagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `UseTablePaginationOptions` |  | Same state props as the footer. Returns { page, pageSize, pageCount, from, to, setPage, setPageSize, slice }. |

## Behavior

- Changing rows per page keeps the first visible row on screen: row 231 at 10 per page lands on page 10 at 25 per page, not back on page 1.
- Type a page and press Enter, or use the arrow keys in the field; empty or out-of-range input settles on the nearest real page.
- The busy spinner waits 150ms before it shows and then stays at least 300ms. Paging again while loading supersedes the request rather than being ignored.
- At a width under 384px the range text and the “Page” word drop, then First and Last go under 448px; zero rows shows “No rows” and disables everything.

## Motion

- Rows leave in 90ms drifting 4px against the paging direction and the new page arrives in 160ms from 6px on the side you paged towards; wait mode keeps table layout intact.
- The range numbers roll digit by digit rather than swapping.
- Arrow and spinner swap in place with a 140ms scale-and-fade. Reduced motion keeps 100ms fades with no travel or scale.

## Accessibility

- A nav landmark named Pagination; every icon button has a name and a title, and is disabled at the edges so Tab skips it.
- The page field is a spinbutton named with its page count; rows per page is a labeled select.
- A polite live region announces “Page 3 of 25, events 21 to 30 of 243” after each change.
