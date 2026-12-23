# Comment Thread

Threaded comments that fold, resolve with a drawn tick and undo deletes.

```bash
npx shadcn@latest add weareparagon/baseford-ui/comment-thread
```

Source: [components/ui/comment-thread.tsx](../components/ui/comment-thread.tsx)

## Usage

```tsx
import { CommentThread } from "@/components/ui/comment-thread";

<CommentThread
  defaultThread={thread}
  currentUser={me}
  onReply={(reply) => api.comments.create(thread.id, reply.body)}
  onEdit={(id, body) => api.comments.update(id, body)}
  onDelete={(id) => api.comments.remove(id)}
  onResolvedChange={(resolved) => api.threads.update(thread.id, { resolved })}
/>
```

## Props

### CommentThread

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `currentUser` (required) | `CommentAuthor` |  | Who is looking. Their comments get Edit and Delete; new replies are authored as them. |
| `thread` | `Thread` |  | Controlled thread: { root, replies, resolved?, resolvedBy?, resolvedAt? }. Pair with onThreadChange. |
| `defaultThread` | `Thread` |  | Uncontrolled starting thread. |
| `onThreadChange` | `(thread: Thread) => void` |  | Every change to the thread: a reply, an edit, a committed delete, resolve. |
| `onReply` | `(reply: ThreadComment) => void \| Promise<unknown>` |  | Persist a reply. It shows at once; a rejected promise marks it failed with Retry and Discard. |
| `onEdit` | `(id: string, body: string) => void \| Promise<unknown>` |  | Persist an edit. A rejection restores the original and reopens the editor with the draft and an error. |
| `onDelete` | `(id: string) => void` |  | Called once the undo window has passed, not when Delete is pressed. |
| `onResolvedChange` | `(resolved: boolean) => void` |  | Called when the thread is resolved or reopened. |
| `expanded` | `boolean` |  | Controlled: whether replies and the reply field are showing. |
| `defaultExpanded` | `boolean` | `false` | Start with replies showing. |
| `onExpandedChange` | `(expanded: boolean) => void` |  | Called when replies are shown or hidden. |
| `undoTimeout` | `number` | `6000` | Milliseconds a deleted comment can be restored. Paused while hovered or focused. |
| `readOnly` | `boolean` | `false` | No replying, editing, deleting or resolving. |
| `replyPlaceholder` | `string` | `"Reply…"` | Placeholder of the reply field. |

### useNow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(none)` | `() => number` |  | The shared clock behind every timestamp: ticks every 30s while the tab is visible, 0 on the server. Pair with formatRelative(date, now). |

## Behavior

- Replies post optimistically. “Sending…” only appears if the request is still out after 300ms, so a fast send never flashes it; a failure keeps the text and offers Retry or Discard.
- Delete turns the comment into a dashed “Reply deleted · Undo” row for 6s, paused while the pointer or focus is on it. onDelete fires only when the window closes; anything pending when the thread unmounts is committed.
- Deleting the first comment keeps it as “This comment was deleted.” while replies remain; with no replies the whole thread goes.
- The reply draft lives above the fold, so hiding and showing replies never loses what was typed. Hover actions float over the header rather than reserving width, so names keep their full length.
- Timestamps render an absolute date on the server and relative time after hydration, from one shared 30s clock, with the full date in the tooltip.

## Motion

- Resolve: the ring fills and the check draws its path in 320ms on the expo ease-out while the icon pops from 0.78 on the pop spring; the first comment folds to one line and replies close over 260–280ms on the in-out quart.
- Every height change (editor opening, delete to tombstone, fold) runs through one measured AutoHeight at 260ms, so the rows below glide instead of jumping. New replies rise 6px on the soft spring.
- The spine grows from the first avatar (scaleY, 280ms) as replies open. On send, the arrow flies up and out and a fresh one rises into its place.
- Reduced motion: heights change instantly and swaps become 100–150ms fades; no travel, pops or path drawing.

## Accessibility

- An article per thread, replies in a labeled list. The toggle carries aria-expanded and aria-controls; resolve is a pressed toggle named “Resolve thread” / “Reopen thread”.
- Menus are Base UI menus (arrow keys, Escape, focus return). After edit, cancel or undo, focus returns to that comment’s menu button; after delete it moves to Undo.
- Enter sends a reply, Shift+Enter adds a line. In the editor, ⌘/Ctrl+Enter saves and Escape cancels.
- A polite live region announces sent, failed, resolved, reopened, deleted and restored.
