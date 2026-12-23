# Infinite List

A scrolling feed that prefetches pages under skeletons and recovers from failures.

```bash
npx shadcn@latest add weareparagon/baseford-ui/infinite-list
```

Source: [components/ui/infinite-list.tsx](../components/ui/infinite-list.tsx)

## Usage

```tsx
import { InfiniteList } from "@/components/ui/infinite-list";

<InfiniteList
  aria-label="Stores movements"
  className="h-[420px]"
  hasMore={hasNextPage}
  onLoadMore={fetchNextPage}
>
  {movements.map((m) => <MovementRow key={m.id} movement={m} />)}
</InfiniteList>
```

## Props

### InfiniteList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The items loaded so far, each with a stable key. Each is wrapped in an article. |
| `hasMore` (required) | `boolean` |  | False once the last page is in; the end line and Back to top appear. |
| `onLoadMore` (required) | `() => unknown` |  | Fetch and append the next page. Return a promise; a rejection shows the error row. |
| `aria-label` | `string` |  | Names the feed. The root is the scroll container; give it a height. |
| `total` | `number` |  | Total items, announced as each item’s aria-setsize. Unknown totals use -1. |
| `skeleton` | `ReactNode` |  | One placeholder row shaped like your row. Defaults to SkeletonRow: an icon and two lines. |
| `skeletonCount` | `number` | `3` | Placeholder rows shown while a page loads. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown when the list finished with no items. |
| `endMessage` | `ReactNode` | `"You’ve reached the end"` | The end-of-list line. |
| `errorMessage` | `ReactNode` | `"Couldn’t load more."` | Shown in the error row beside Try again. |
| `rootMargin` | `string` | `"0px 0px 240px 0px"` | How far below the fold the next page starts loading. |
| `retryOnce` | `boolean` | `true` | Retry a failed page once after 1.2s, quietly, before showing the error. |

### SkeletonRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `wide` | `boolean` | `true` | Alternates line lengths so a stack of placeholders doesn’t look like a barcode. |

## Behavior

- A sentinel past the last row starts the next page 240px early; the observer is rebuilt after each page, so a page too short to fill the view loads the next one straight away.
- A failure is retried once, silently. If that fails too, an error row replaces the skeletons in place and loading stops until Try again, so a dead network never loops.
- If you are already at the bottom when a page starts or fails, the skeletons or the error row scroll into view; if you are reading higher up, nothing moves.
- After Try again, focus goes to the first new item, or back to Try again if it failed again.

## Motion

- Skeletons pulse at 2.5s, staggered 160ms per row, so the stack breathes rather than blinks.
- Arriving rows crossfade where the skeletons stood over 200ms with no travel, 20ms apart: content replaces its placeholder, it doesn’t slide in.
- The error and end rows rise 4px as they fade in. Reduced motion stops the pulse and keeps short fades only.

## Accessibility

- role="feed" with aria-busy while loading; each item is an article with aria-posinset and aria-setsize.
- One tab stop: Page Down / Page Up, the arrows and j / k move between items, Home and End jump to the first and last loaded item. End on a finished list also reveals the end line.
- The error message is role="alert"; skeletons are aria-hidden.
