# Pagination

Numbered pages with a sliding pill, a rolling range and a steady width.

```bash
npx shadcn@latest add weareparagon/baseford-ui/pagination
```

Source: [components/ui/pagination.tsx](../components/ui/pagination.tsx)

## Usage

```tsx
import { Pagination } from "@/components/ui/pagination";

<Pagination
  total={312}
  page={page}
  onPageChange={setPage}
  pageSizeOptions={[10, 20, 50]}
  itemName="work orders"
/>

// Only the page count known, in a tight spot.
<Pagination variant="compact" pageCount={48} />
```

## Props

### Pagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` | `number` |  | The current page, from 1. Controlled with onPageChange; out-of-range values are clamped. |
| `defaultPage` | `number` | `1` | Starting page when uncontrolled. |
| `onPageChange` | `(page: number) => void` |  | Called with the new page. |
| `total` | `number` |  | Total item count. Turns on the summary and the page size select. |
| `pageCount` | `number` |  | Number of pages when the item count isn't known. Ignored when total is set. |
| `pageSize` | `number` |  | Items per page, controlled with onPageSizeChange. |
| `defaultPageSize` | `number` | `pageSizeOptions[0] ?? 20` | Starting page size when uncontrolled. |
| `onPageSizeChange` | `(pageSize: number) => void` |  | Called when a new size is picked. The page is moved so the first row you saw stays on screen. |
| `pageSizeOptions` | `number[]` |  | Sizes to offer. Two or more show the select. |
| `siblings` | `number` | `1` | Pages shown either side of the current one. |
| `variant` | `"full" \| "compact"` | `"full"` | Numbered pages, or arrows around an editable page field. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px controls. |
| `summary` | `boolean \| ({ from, to, total }) => ReactNode` | `true` | The “Showing 21–40 of 312” line. A function words it your way; false hides it. |
| `itemName` | `string` | `"results"` | What the items are called in the summary. |
| `getPageHref` | `(page: number) => string` |  | Render pages as real links for crawlable lists. Clicks still call onPageChange. |
| `jump` | `number` | `5` | How many pages an ellipsis skips when pressed. |
| `disabled` | `boolean` | `false` | Dims every control and ignores presses, for while a page is loading elsewhere. |

### usePagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` (required) | `number` |  | The current page. Returns an array of page numbers and "start-ellipsis" / "end-ellipsis" markers. |
| `pageCount` (required) | `number` |  | Number of pages. |
| `siblings` | `number` | `1` | Pages either side of the current one. |
| `boundaries` | `number` | `1` | Pages always shown at each end. |

## Behavior

- Past seven pages the list always has the same number of slots, and an ellipsis never stands in for a single page, so the control holds its width while you page through.
- Each ellipsis is a shortcut: it jumps five pages in its direction and turns into a double chevron on hover and focus to say so.
- The summary reserves the width of its longest possible range, so the size select beside it never shuffles when 1–20 becomes 301–312.
- Compact mode takes typed pages: Enter or blur commits, out-of-range numbers clamp, nonsense reverts, Escape cancels and ArrowUp/Down step.
- Previous and next at the ends are aria-disabled rather than disabled, so a keyboard user pressing through to the last page keeps focus on the button.

## Motion

- One pill slides to the chosen page on the snappy spring (520/38); page numbers that stay slide to their new slots and the ones leaving scale to 0.8 and fade in 100ms.
- The range in the summary rolls digit by digit instead of flashing. Chevrons nudge 1px toward their direction on hover; presses scale to 0.94 in 75ms.
- Pages picked from the keyboard render on the same frame. Reduced motion drops the slide and scale for a 150ms fade and stops the digits rolling.

## Accessibility

- A nav labeled Pagination; the current page carries aria-current="page" and every button has a name such as “Page 4” or “Forward 5 pages, to page 9”.
- The summary is a polite status, so the new range is read out after each change.
- The size select is a Base UI select with full keyboard support; the compact page field is a labeled numeric input that opens the number pad on phones.
