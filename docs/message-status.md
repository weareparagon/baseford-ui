# Message Status

Delivery ticks that morph from clock to check to read, with a pressable retry.

```bash
npx shadcn@latest add weareparagon/baseford-ui/message-status
```

Source: [components/ui/message-status.tsx](../components/ui/message-status.tsx)

## Usage

```tsx
import { MessageStatus } from "@/components/ui/message-status";

<MessageStatus status="delivered" />

// Under the latest message, with words and a way back from a failed send.
<MessageStatus status={message.status} time="09:41Z" label onRetry={() => resend(message.id)} />
```

## Props

### MessageStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"sending" \| "sent" \| "delivered" \| "read" \| "failed"` |  | Where the message is. Changing it morphs the ticks rather than swapping icons. |
| `time` | `string` |  | Already formatted time, added to the label and the accessible name ("Read 9:41"). Ignored while sending or failed. |
| `label` | `boolean` | `false` | Show the words beside the ticks. Without it the ticks carry the name for screen readers. |
| `align` | `"start" \| "end"` | `"end"` | Side the ticks sit on. End keeps them pinned to the right edge under a right-aligned bubble. |
| `onRetry` | `() => void` |  | Resend a failed message. When set, the failed state is a button; icon-only it gets a tooltip. |
| `labels` | `Partial<Record<Status, string>>` |  | Replace any of the words: Sending…, Sent, Delivered, Read, Not delivered. |
| `retryLabel` | `string` | `"Try again"` | Text of the retry action. |
| `announce` | `boolean` | `false` | Announce every change politely. Failures are announced regardless. |

## Behavior

- The clock waits 300ms before it shows, so a send that settles quickly goes straight to a check with no flash of progress.
- All labels share one grid cell aligned to the ticks, so the ticks never move and nothing beside them shifts as the words change.
- Retrying hands focus to the status that replaces the button, so keyboard users stay on the message instead of landing on the page.
- Color follows the text around it (fg-3, fg for read, danger for failed), so it can sit inside or outside a bubble.

## Motion

- One drawing morphs: the check draws its path in 300ms on the expo ease-out; delivered slides the first check 2.25px left on the snappy spring while the second draws in 60ms behind it.
- Read brightens the pair and gives it one 1.18× nod over 340ms, a change you catch from the corner of your eye.
- The clock's hand turns once every 2.4s only while sending. Labels slide 5px with a 2px blur in 220ms.
- Reduced motion keeps 150ms fades, draws checks whole, stops the hand and drops the nod, slide and blur.

## Accessibility

- The ticks are role=img with the full state as the name, time included ("Read 9:41").
- Failed with onRetry is a native button named "Not delivered. Try again"; icon-only it has a tooltip and a 40px touch target.
- A polite live region announces a failed send, and every change when announce is on.
