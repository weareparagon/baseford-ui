# Unread Divider

New-messages line that draws out, counts up and folds away once read.

```bash
npx shadcn@latest add weareparagon/baseford-ui/unread-divider
```

Source: [components/ui/unread-divider.tsx](../components/ui/unread-divider.tsx)

## Usage

```tsx
import { UnreadDivider } from "@/components/ui/unread-divider";

{messages.map((m) => (
  <Fragment key={m.id}>
    {m.id === firstUnreadId && (
      <UnreadDivider count={unreadCount} scrollOnMount onSeenChange={() => markRead(channel)} />
    )}
    <Message {...m} />
  </Fragment>
))}
```

## Props

### UnreadDivider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `number` |  | How many messages are new. Rolls as more arrive. Without it the label is New messages. |
| `label` | `string \| (count?: number) => string` |  | Replace the words, for other languages. A string or function turns the rolling count off. |
| `seen` | `boolean` |  | Controlled read state. Setting it true plays the exit right away. |
| `defaultSeen` | `boolean` | `false` | Uncontrolled starting state. |
| `onSeenChange` | `(seen: boolean) => void` |  | Called once it has been fully on screen for seenDelay. Mark the channel read here. |
| `seenDelay` | `number` | `3000` | Milliseconds fully visible, in a visible tab, before it counts as read. Scrolling away restarts the wait. |
| `afterSeen` | `"collapse" \| "dim" \| "keep"` | `"collapse"` | Fold away, dim to a quiet line that keeps its place, or stay as it is. |
| `scrollOnMount` | `boolean` | `false` | Scroll the nearest scrolling ancestor so the divider sits a quarter of the way down. The page itself never scrolls. |

### useSeen

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(ref, { delay, enabled, onSeen })` | `(RefObject<Element>, { delay?: number; enabled?: boolean; onSeen: () => void }) => void` |  | The read timer on its own: fires after the element has been fully visible for delay ms without a break. |

## Behavior

- Seen means fully on screen, inside its scrolling pane, in a visible tab, for 3 seconds without a break. Scrolling it off or switching tabs starts the wait again, so a glance never marks a channel read.
- More messages arriving before it is read roll the count up in place; the line never moves.
- Collapsing waits for the label to leave, then folds the 36px row over 300ms, so content below closes up smoothly instead of jumping. Use dim when nothing may move at all.
- scrollOnMount places the first unread message a quarter of the way down the pane, once, and only scrolls that pane.

## Motion

- On arrival the lines draw outward from the label (scaleX from 0, 550ms expo ease-out) while the label rises 3px out of a 2px blur in 320ms.
- When read, the lines retract into the label in 300ms, the label fades and blurs out 140ms later, and the row folds with grid-template-rows on the in-out quart curve after a 300ms hold.
- Reduced motion keeps 200ms fades and drops the drawing, travel, blur and fold.

## Accessibility

- A separator named by its words, such as 3 new messages. It is not focusable, and it leaves the accessibility tree once it has collapsed.
- It announces nothing: the messages beneath it are the news, and your message log should already announce them.
