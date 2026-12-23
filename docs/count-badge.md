# Count Badge

A count that rolls its digits, pops when it rises and caps at 99+.

```bash
npx shadcn@latest add weareparagon/baseford-ui/count-badge
```

Source: [components/ui/count-badge.tsx](../components/ui/count-badge.tsx)

## Usage

```tsx
import { CountBadge } from "@/components/ui/count-badge";

// Inside the button, so the count becomes part of its name.
<button className="relative">
  <span className="sr-only">Notifications</span>
  <BellIcon />
  <CountBadge count={unread} position="top-right" label={(n) => `${n} unread`} />
</button>

// Wrapping an avatar, pulled in to its rim.
<CountBadge count={1} dot overlap="circular">
  <Avatar name="J. Lindqvist" />
</CountBadge>
```

## Props

### CountBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` (required) | `number` |  | The number to show. Hidden at 0 unless showZero. |
| `max` | `number` | `99` | Above this the badge reads 99+. The accessible label keeps the real number. |
| `dot` | `boolean` | `false` | A dot instead of digits, shown while count is above 0. |
| `showZero` | `boolean` | `false` | Keep a 0 on screen instead of scaling out. |
| `size` | `"sm" \| "md"` | `"md"` | 16px or 18px tall; the dot is 8px or 10px. |
| `tone` | `"solid" \| "danger" \| "muted"` | `"solid"` | Foreground fill, danger for things that need action, or a quiet outlined count for lists. |
| `position` | `"inline" \| "top-right" \| "bottom-right"` | `"top-right" with children, else "inline"` | Anchored corner, or inline in a row. Anchored badges position against the nearest positioned ancestor. |
| `overlap` | `"rectangular" \| "circular"` | `"rectangular"` | Circular pulls the badge in to the rim of a round anchor. |
| `label` | `(count: number) => string` | `(n) => `${n} new`` | Visually hidden text inside the badge, read as part of whatever contains it. |
| `announce` | `boolean` | `false` | Announce changes through a polite live region. |
| `children` | `React.ReactNode` |  | The anchor to wrap: an avatar, an icon. |

## Behavior

- Only rises pop. A falling count is the person reading things, so it rolls down quietly, and the first appearance from 0 gets its entrance instead of a pop.
- Past max it reads 99+, and still pops on every new arrival so a busy inbox keeps signaling. Screen readers get the real number.
- At 0 it scales out showing the last number it had, rather than rolling to 0 first and then leaving.
- Anchored badges draw a 2px cutout ring from --badge-cutout (default --frame), so set it to the surface the anchor sits on.

## Motion

- Digits roll in 420ms on the expo ease-out, clipped to the pill. The pill widens with them, so 9 to 10 grows rather than jumps.
- A rise scales the badge to 1.18 in 90ms, then springs back on the pop spring (600/30). A dot sends out one ring to 2.6× over 700ms instead.
- Enter and exit scale between 0.4 and 1 with a 2px blur; the exit takes 160ms. Reduced motion swaps all of it for a 150ms fade and digits that change in place.

## Accessibility

- The drawn badge is aria-hidden. Its label renders as visually hidden text, so a badge inside a button reads as "Notifications 3 unread". Name that button with text (sr-only), not aria-label, which would replace the count.
- With announce, the label sits in a polite live region for counts that change while focus is elsewhere.
- Color is never the only signal: danger badges still carry the number, and dots carry a label.
