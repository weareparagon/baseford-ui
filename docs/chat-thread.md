# Chat Thread

Grouped bubbles with tails, pinned to the latest while new messages rise in.

```bash
npx shadcn@latest add weareparagon/baseford-ui/chat-thread
```

Source: [components/ui/chat-thread.tsx](../components/ui/chat-thread.tsx)

## Usage

```tsx
import { ChatThread } from "@/components/ui/chat-thread";

<ChatThread
  label="Conversation with R. Okafor"
  messages={messages}
  authors={[{ id: me.id, name: "You" }, { id: "okafor", name: "R. Okafor" }]}
  currentUserId={me.id}
  typing={typingIds}
  onReply={(m) => setReplyTo(m)}
  onRetry={(m) => resend(m.id)}
  footer={<MessageComposer onSend={send} />}
/>
```

## Props

### ChatThread

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` (required) | `ChatMessage[]` |  | Oldest first: id, authorId, at, and text or content. Own messages take status; any message can carry replyTo and edited. |
| `authors` (required) | `ChatAuthor[]` |  | Everyone in the thread: id, name and an optional avatar URL. |
| `currentUserId` (required) | `string` |  | Whose messages sit on the right in the filled bubble. |
| `typing` | `string[]` | `[]` | Author ids typing now. Shows a typing bubble that arrives like a message. |
| `onReply` | `(message: ChatMessage) => void` |  | From the hover button, R or Enter on a focused message, or a swipe right on touch. |
| `onRetry` | `(message: ChatMessage) => void` |  | Resend a message whose status is failed. |
| `showNames` | `boolean` |  | Names and avatars on other people's groups. Defaults to on when more than two people have written. |
| `groupWindow` | `number` | `5` | Minutes. Messages from one person this close together share a group and one tail. |
| `locale` | `string` |  | For times and days. Defaults to the reader's. |
| `timeZone` | `string` |  | For times and day breaks. Defaults to the reader's. |
| `empty` | `React.ReactNode` |  | Shown when there are no messages. |
| `hasOlder` | `boolean` | `false` | More history exists above. |
| `onLoadOlder` | `() => Promise<unknown> \| void` |  | Called near the top. Prepended messages keep the reader's place and don't animate in. |
| `footer` | `React.ReactNode` |  | The composer, under the thread. The jump-to-latest pill floats just above it. |
| `label` | `string` | `"Conversation"` | The log's accessible name. |

### groupMessages

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(messages, currentUserId, options)` | `(ChatMessage[], string, { windowMinutes?, timeZone?, showNames? }) => ChatRow[]` |  | The grouping on its own: day rows, and each message's position (single, first, middle, last) for building your own layout. |

## Behavior

- Stays pinned to the newest message while you're at the bottom; scroll up and it leaves you alone, with a pill that counts what arrived. Sending your own message always brings you back down.
- Groups by sender, day and a five-minute window: grouped corners tighten on the sender's side and only the last bubble gets a tail. Day breaks read Today, Yesterday, a weekday, then a date.
- Times, your ticks and reply float beside a bubble on hover or focus without taking its width. On touch, swipe the thread left to see every time and swipe a message right to reply.
- The last message you sent carries its words (Sending…, Delivered, Read); a failed one says Not delivered with Try again. Dates render in UTC for the server, then switch to the reader's zone after hydration.
- Scrolling by hand floats the day you're reading at the top, and it fades a second after you stop. Arrivals, resizes and pinning never show it.

## Motion

- A new message's row opens its height over 300ms on the expo ease-out while the bubble rises out of a 2px blur from 0.96: 28px for yours, from the composer, 14px for theirs. Pinned scrolling follows the height every frame, so older messages glide up instead of jumping.
- The hover cluster fades in 150ms and slides 4px toward the bubble. The jump pill springs up 8px on the snappy spring and its count rolls.
- Swipes follow the finger 1:1, rubber-band past 56–64px at a quarter speed, and settle back on the snappy or soft spring.
- Reduced motion drops the rise, the height growth and the slides; messages and the pill fade in over 150ms and jumps are instant.

## Accessibility

- The thread is a named log, so new messages are announced politely; each message starts with a hidden "R. Okafor, Tuesday, November 24 at 14:07:" so grouped bubbles still say who and when.
- One tab stop: arrows walk messages, Home and End jump, R or Enter replies, Escape returns to the log. The focused message shows its time and actions.
- The jump pill says how many new messages it will show you; hover actions are also reachable by keyboard shortcut, so nothing is pointer-only.
