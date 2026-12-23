# Comment Composer

Grows on focus, @mentions teammates, sends on ⌘↵ and keeps the draft.

```bash
npx shadcn@latest add weareparagon/baseford-ui/comment-composer
```

Source: [components/ui/comment-composer.tsx](../components/ui/comment-composer.tsx)

## Usage

```tsx
import { CommentComposer } from "@/components/ui/comment-composer";

<CommentComposer
  author={me}
  users={crew}
  draftKey={`work-order-${order.id}`}
  onSubmit={({ body, mentions }) =>
    api.comments.create(order.id, { body, notify: mentions.map((m) => m.id) })
  }
/>
```

## Props

### CommentComposer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onSubmit` (required) | `(comment: { body: string; mentions: ComposerMention[] }) => void \| Promise<unknown>` |  | Post the comment. While the promise is pending the field locks; a rejection keeps the text and shows an error under the field. |
| `value` | `string` |  | Controlled text. |
| `defaultValue` | `string` | `""` | Uncontrolled starting text. |
| `onValueChange` | `(text: string) => void` |  | Called on every edit, including mentions and formatting. |
| `users` | `ComposerUser[]` | `[]` | People who can be @mentioned: { id, name, detail?, avatarUrl? }. Empty turns mentions off. |
| `author` | `{ name: string; avatarUrl?: string }` |  | Shows the writer’s avatar beside the field. |
| `placeholder` | `string` | `"Add a comment…"` | Also the field’s accessible name, without the ellipsis. |
| `submitLabel` | `string` | `"Comment"` | The send button’s label. |
| `draftKey` | `string` |  | Persist the draft in localStorage under this key. Cleared when the comment posts. |
| `maxLength` | `number` |  | A counter appears at 80%; past the limit the field turns red and sending is blocked. |
| `disabled` | `boolean` | `false` | Dims the composer and takes it out of the tab order. |
| `defaultExpanded` | `boolean` | `false` | Start open, with the toolbar showing. |
| `autoFocus` | `boolean` | `false` | Focus the field on mount, e.g. after pressing Reply. |
| `portalContainer` | `HTMLElement \| null` |  | Where the mention list portals to. Defaults to document.body. |

### findMentions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(text, users)` | `(text: string, users: ComposerUser[]) => ComposerMention[]` |  | The mention parser on its own: every “@Name” of a known user with its range, longest names first. |

## Behavior

- Mentions are read from the text, not tracked beside it, so a paste, an undo or a controlled value can’t leave them out of sync. Backspace at the end of a mention removes the whole name.
- Formatting and mentions are typed through the browser’s own insertText, so ⌘Z undoes them like any keystroke. Pressing Bold again on bold text unwraps it.
- Blur with text keeps it open; Escape folds it to one line and marks it “Draft” without losing a word. With draftKey the text also survives a reload, and is cleared once it posts.
- While posting, the text dims and locks; a failure puts it back as it was with an error under the field.

## Motion

- Focus opens the field from one line to three and slides the toolbar in (240ms, in-out quart); typing new lines resizes instantly, because motion there would read as lag.
- Send: the label swaps to a spinner, then “Posted” pops in on the pop spring while its tick draws in 300ms. At the same moment the posted words lift 14px and blur away on the expo curve, fading on ease-in so you see them go.
- The mention list fades in 100ms with a 2px settle, since it opens from typing many times a day. Reduced motion keeps short fades and drops the lift, blur, pop and path draw.

## Accessibility

- The textarea is a combobox while mentions are on: ArrowUp/Down move through people, Enter or Tab picks, Escape dismisses. Matches and picks are announced.
- ⌘/Ctrl+Enter sends, ⌘/Ctrl+B, I and E format; the toolbar is a Base UI toolbar with arrow-key navigation and tooltips that show each shortcut.
- The send button keeps its width and name through every state, with aria-busy while posting. Errors are linked to the field with aria-describedby and announced.
