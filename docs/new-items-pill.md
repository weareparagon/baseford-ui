# New Items Pill

Holds new feed items behind a rolling count until the reader asks for them.

```bash
npx shadcn@latest add weareparagon/baseford-ui/new-items-pill
```

Source: [components/ui/new-items-pill.tsx](../components/ui/new-items-pill.tsx)

## Usage

```tsx
import { NewItemsPill, useNewItems } from "@/components/ui/new-items-pill";

const scrollRef = useRef<HTMLDivElement>(null);
const { visible, pending, reveal, fresh } = useNewItems(events, { getKey: (e) => e.id, scrollRef });

<div className="relative">
  <NewItemsPill count={pending.length} onReveal={reveal} noun={{ one: "new event", other: "new events" }} />
  <div ref={scrollRef} tabIndex={0} aria-label="Hangar activity" className="overflow-y-auto">
    {visible.map((e) => <EventRow key={e.id} event={e} highlighted={fresh.has(e.id)} />)}
  </div>
</div>
```

## Props

### NewItemsPill

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` (required) | `number` |  | Items waiting. The pill slides in above 0 and leaves at 0. |
| `onReveal` (required) | `() => void` |  | Called on press. Pass reveal from useNewItems. |
| `noun` | `{ one: string; other: string }` | `{ one: "new update", other: "new updates" }` | The words after the number. |
| `authors` | `{ id: string; name: string }[]` | `[]` | Who posted the waiting items. The latest three show as overlapping initials. |
| `position` | `"absolute" \| "fixed"` | `"absolute"` | Over the nearest positioned parent, or pinned to the viewport. 12px from the top, centered. |

### useNewItems

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `T[]` |  | The whole feed, newest first, as your data layer has it. |
| `getKey` (required) | `(item: T) => string \| number` |  | A stable id per item. |
| `scrollRef` (required) | `RefObject<HTMLElement \| null>` |  | The feed's scroll container. Returns { visible, pending, reveal, fresh }. |
| `freshFor` | `number` | `2400` | Milliseconds the just-inserted keys stay in fresh, for a highlight that fades. |

## Behavior

- Only items above the newest one on screen are held back. A page appended at the bottom flows straight in, and a feed that starts empty takes its first batch at once.
- Reveal scrolls to the top first and inserts once it lands, so the new rows arrive in view instead of shoving content mid-scroll. Already at the top, it inserts immediately.
- If the pill had keyboard focus, focus moves to the feed as the pill leaves, rather than falling back to the page.
- More arriving while it shows rolls the number and nudges the pill; the author stack pushes the newest face in on the right.

## Motion

- Enters 14px from above with a 2px blur on the snappy spring (520/38); leaves upward in 160ms, the way the reader is about to scroll.
- The count rolls in 420ms on the expo ease-out. A rise while visible scales the pill to 1.05 for 90ms, then springs back on the pop spring.
- In the demo, revealed rows fall in 10px on the soft spring, 30ms apart and capped at eight, while existing rows slide down by layout. Reduced motion jumps the scroll and keeps 150ms fades.

## Accessibility

- A native button named by its text ("3 new events"); the author initials are aria-hidden.
- A polite status region announces the waiting count as it changes, because the pill appears where focus isn't.
- The pill draws at 32px and extends to 44px on touch. The scroll container should be focusable with a label so keyboard users can read the feed.
