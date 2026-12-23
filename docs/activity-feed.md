# Activity Feed

A timeline of who did what, grouped by day, that holds your place as it updates.

```bash
npx shadcn@latest add weareparagon/baseford-ui/activity-feed
```

Source: [components/ui/activity-feed.tsx](../components/ui/activity-feed.tsx)

## Usage

```tsx
import { ActivityFeed } from "@/components/ui/activity-feed";

<ActivityFeed
  items={events}
  maxHeight={420}
  hasMore={page.hasMore}
  onLoadMore={() => fetchOlder().then((older) => setEvents((e) => [...e, ...older]))}
  endLabel="Cell A commissioned · 14 Aug"
/>

// One event:
{ id: "e_91", kind: "approve", actor: { name: "Anika Mehta" }, action: "passed first article on",
  target: { label: "J-4128", href: "/jobs/4128" }, at: "2026-09-22T14:02:00Z" }
```

## Props

### ActivityFeed

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `ActivityItem[]` |  | Newest first: { id, actor, action, target?, suffix?, detail?, at, kind?, icon? }. Prepend for live events, append for older pages. |
| `maxHeight` | `number \| string` |  | Makes the feed its own scroll area, with sticky day headers, a faded bottom edge and the “N new” pill. |
| `onLoadMore` | `() => void \| Promise<unknown>` |  | Fetch older items. The button shows progress while the promise is pending and Try again if it rejects. |
| `hasMore` | `boolean` | `false` | Whether older items exist. When false the timeline ends on endLabel. |
| `loading` | `boolean` | `false` | First load: shows rows shaped like the feed instead of the empty state. |
| `endLabel` | `ReactNode` |  | Where the history begins, e.g. “Repository created · 14 Aug”. |
| `emptyLabel` | `ReactNode` | `"No activity yet"` | Title of the empty state. |
| `label` | `string` | `"Activity"` | Accessible name of the feed region. |

## Behavior

- Events are grouped under Today, Yesterday, the weekday, then the date. Recent times read as “4m”; older ones as the clock time, with the full date on hover.
- When new events arrive while you’re scrolled down, the row you were reading stays exactly where it was and an “N new” pill appears; pressing it scrolls up and clears it.
- kind picks the icon and its meaning color (merge, deploy, approve, request-changes, close…); icon overrides it. detail holds a quote, a commit list or anything else under the sentence.
- Load older shows progress in place, keeps what’s loaded if it fails and offers Try again; the timeline ends on a hollow node with endLabel.

## Motion

- A live event opens its row’s height over 280ms (in-out quart), its icon pops in on the pop spring 120ms later, and the row starts faintly lit and cools over 1.4s so the eye finds it.
- Events that arrive off screen appear at full height instead, so nothing moves under the reader. The pill drops in 8px on the snappy spring.
- Reduced motion: rows and the pill fade in 120–150ms with no height, pop or travel; the pill scrolls instantly.

## Accessibility

- A labeled region with one group per day, each named by its sticky heading, and an ordered list of events. aria-busy is set while loading.
- Targets with an href are real links with visible focus; the time element carries the machine-readable date.
- New events and load failures are announced politely; the pill is a button that says how many are new.
