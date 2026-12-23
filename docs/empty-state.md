# Empty State

One line, one reason, one action, with an icon that draws itself in.

```bash
npx shadcn@latest add weareparagon/baseford-ui/empty-state
```

Source: [components/ui/empty-state.tsx](../components/ui/empty-state.tsx)

## Usage

```tsx
import { EmptyState } from "@/components/ui/empty-state";

<EmptyState
  variant="first-use"
  heading="No inspection schedules for 4-0112"
  description="A schedule raises the work orders for an inspection each time the tail reaches its interval."
>
  <Button onClick={createSchedule}>Create schedule</Button>
</EmptyState>

<EmptyState variant="no-results" size="sm" heading={<>No work orders match “{query}”</>}>
  <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
</EmptyState>
```

## Props

### EmptyState

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `heading` (required) | `ReactNode` |  | One line saying what would be here. Balanced if it wraps. |
| `description` | `ReactNode` |  | One short line on why it matters or how it fills. |
| `variant` | `"default" \| "first-use" \| "no-results" \| "inbox-zero"` | `"default"` | Sets the drawn icon. first-use adds a dashed edge: a place waiting to be filled. inbox-zero tints the tile as good news. |
| `children` | `ReactNode` |  | The action that fills it: one primary button, optionally a quieter second. |
| `icon` | `ReactNode` |  | Replaces the variant’s icon (20px, currentColor). Pass null for no tile. |
| `size` | `"sm" \| "md"` | `"md"` | sm sits inside a table, menu or popover; md fills a region. |
| `headingLevel` | `2 \| 3 \| 4` | `3` | The heading element, so it fits the page outline. |

## Behavior

- Lives inside the region it describes, at the region’s size: give it flex-1 or a height and it centers itself, never a page takeover.
- no-results is a different state from first-use: say what was searched and offer Clear filters, not Create.
- The entrance runs once on mount. Changing the heading as someone types updates it in place without replaying.
- Text is capped at 34ch and balanced, so long headings wrap into two even lines instead of an orphan.

## Motion

- The tile rises 6px from 0.94 scale over 460ms on the expo ease-out; heading, description and actions follow 50ms apart, rising 6px from a 2px blur.
- The icon strokes draw in behind it (400–550ms), detail last: the plus, the magnifier’s handle, the tick.
- Reduced motion keeps a 200ms fade and resolves travel, blur and the drawing instantly, from the same starting pose so server and client HTML match.

## Accessibility

- role="status", so a list that filters down to nothing is announced politely.
- The heading is a real heading (h3 by default); the icon tile is aria-hidden.
- When the action that removes the empty state is pressed, send focus somewhere that still exists (the demo returns it to the search field).
