# Reply Preview

The quoted message slides up above the composer and jumps back to its original.

```bash
npx shadcn@latest add weareparagon/baseford-ui/reply-preview
```

Source: [components/ui/reply-preview.tsx](../components/ui/reply-preview.tsx)

## Usage

```tsx
import { ReplyPreview, ReplyQuote } from "@/components/ui/reply-preview";

// Above the text you're writing (here in the composer's header slot).
<MessageComposer
  header={<ReplyPreview target={replyTo} onCancel={() => setReplyTo(null)} />}
  onSend={({ text }) => send({ text, replyTo: replyTo?.id })}
/>

// Inside the reply's bubble. The original needs data-message-id to be found.
<li data-message-id={message.id}>
  <ReplyQuote target={message.replyTo} />
</li>
```

## Props

### ReplyPreview

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `target` (required) | `ReplyTarget \| null` |  | The message being answered: id, author, text, and optionally kind, detail, thumbnail or deleted. Null hides the bar. |
| `onCancel` (required) | `() => void` |  | Drop the reply. Called by the cross and by Escape; focus goes back to the field. |
| `onJump` | `(id: string) => void` |  | Pressing the quote. Defaults to jumpToMessage, which finds the original in the page. |
| `label` | `string` | `"Replying to"` | Words before the author's name. |
| `escapeToCancel` | `boolean` | `true` | Escape anywhere in the surrounding form cancels, unless something else already handled it. |

### ReplyQuote

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `target` (required) | `ReplyTarget` |  | The original. With deleted set, it says so and stops being a link. |
| `onJump` | `(id: string) => void` |  | Pressing the quote. Defaults to jumpToMessage. |
| `lines` | `1 \| 2` | `2` | Lines of the original before it's cut. |

### jumpToMessage

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Finds [data-message-id] with this id, centers it in its own scroller, flashes the row, pulses its [data-bubble] and focuses it. Returns false if it isn't rendered, so you can load older messages first. |
| `options` | `{ root?: ParentNode; reduce?: boolean; focus?: boolean }` |  | Where to search, whether to skip motion (defaults to the user's setting), and whether to move focus (default true). |

## Behavior

- Replying to another message while the bar is open swaps its contents in place; the bar doesn't close and reopen.
- Long originals are cut to one line in the bar and two in the bubble. Voice notes, photos and files show their kind and length with an icon; a deleted original says so and can't be pressed.
- The jump scrolls only the conversation's own scroller, never the page around it, and waits for the scroll to arrive before the flash, so the eye lands on it while it's still bright.
- Canceling hands focus to the form's field, because the cross that had it is gone.

## Motion

- The bar opens its height in 240ms on the expo ease-out while its contents rise 10px out of a 2px blur, so it slides up from the text rather than dropping in. It closes in 180ms.
- Swapping targets moves the old quote up 6px and out as the new one arrives from below, 200ms.
- The original's row washes to 11% foreground and fades over 1.4s; its bubble swells 3.5% and settles in 380ms.
- Reduced motion jumps instantly, keeps the wash, and drops the swell, slides and blur.

## Accessibility

- Both quotes are buttons named with the author, the text and Show original. The cross is Cancel reply, with Escape in aria-keyshortcuts.
- The jump moves focus to the original (tabindex -1 is added if needed) so screen readers read the message you asked for.
- Starting a reply is announced politely: "Replying to K. Tanaka".
