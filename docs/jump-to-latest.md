# Jump to Latest

Follows new messages at the bottom, then counts them when you scroll away.

```bash
npx shadcn@latest add weareparagon/baseford-ui/jump-to-latest
```

Source: [components/ui/jump-to-latest.tsx](../components/ui/jump-to-latest.tsx)

## Usage

```tsx
import { ChatScroll, ChatScrollViewport, JumpToLatest } from "@/components/ui/jump-to-latest";

<ChatScroll itemCount={messages.length} className="h-[480px]">
  <div className="relative flex min-h-0 flex-1 flex-col">
    <ChatScrollViewport contentProps={{ role: "log" }}>
      {messages.map((m) => <Message key={m.id} {...m} />)}
    </ChatScrollViewport>
    <JumpToLatest />
  </div>
  <Composer />{/* calls useChatScroll().scrollToBottom() on send */}
</ChatScroll>
```

## Props

### ChatScroll

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `itemCount` | `number` |  | How many messages there are. Growth while the reader is scrolled up becomes the unseen count. |
| `children` | `ReactNode` |  | The viewport, the jump button, and anything that needs the scroll state (a composer calling scrollToBottom). |

### ChatScrollViewport

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Messages"` | Name of the focusable scroll region. |
| `contentProps` | `ComponentProps<"div">` |  | Props for the growing element inside, such as role="log". |

### JumpToLatest

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `(count: number) => string` | `"new message" / "new messages"` | Words after the rolling count, for plurals and other languages. |
| `emptyLabel` | `string` | `"Jump to latest"` | Accessible name, and the lead of it once there is a count. |
| `align` | `"center" \| "end"` | `"center"` | Centered over the messages, or in the bottom-right corner. |

### useStickToBottom

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `itemCount` | `number` |  | Same as on ChatScroll. Returns { viewportRef, contentRef, stuck, unseen, far, scrollToBottom } for building your own. |

### useChatScroll

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `()` | `() => StickToBottom` |  | The state from inside a ChatScroll. Call scrollToBottom() when the user sends, so their own message always brings them down. |

## Behavior

- It follows the content's size, not the item count, so streaming replies, late images and expanding previews all stay pinned while the reader is at the bottom.
- Only a move up lets go. Content growing, or the browser clamping the scroll when content shrinks, never unpins; returning to within 4px of the bottom pins again and clears the count.
- Nothing new and only a little way up, it stays out of the way; past half a screen it appears as a quiet round button, and with new messages it becomes a filled pill with the count.
- A long jump skips to a screen and a half from the bottom and glides the rest, so it never takes seconds. Keyboard users land in the message pane, not on a button that just vanished.

## Motion

- Rises 10px from 0.9 on the snappy spring and drops away in 140ms. Widening from circle to pill is a layout animation on the same spring, with the label fading out of a 2px blur.
- The count rolls digit by digit, and the arrow ticks down from 5px above on the pop spring each time another message lands.
- Reduced motion swaps the travel and scale for 150ms fades, and jumps instantly instead of scrolling smoothly.

## Accessibility

- The viewport is a focusable, named region, so arrow keys, Page Down and End scroll it; put role="log" on its content so new messages are announced.
- The button's name carries the count (Jump to latest, 3 new messages) while the visible count stays decorative. It sits in the tab order right after the messages.
- Pressing it moves focus into the message pane, because the button leaves as soon as you reach the bottom.
