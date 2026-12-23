# Textarea

Grows with its text between row limits, counts near the limit, sends on ⌘↵.

```bash
npx shadcn@latest add weareparagon/baseford-ui/textarea
```

Source: [components/ui/textarea.tsx](../components/ui/textarea.tsx)

## Usage

```tsx
import { Textarea } from "@/components/ui/textarea";

<Textarea
  aria-label="Reply"
  placeholder="Reply to K. Tanaka…"
  minRows={2}
  maxRows={6}
  limit={500}
  onModEnter={(text) => sendReply(text)}
  actions={<Button size="sm">Reply</Button>}
/>
```

## Props

### Textarea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text, when controlled. Pair with onValueChange. |
| `defaultValue` | `string` | `""` | The starting text, when uncontrolled. |
| `onValueChange` | `(value: string) => void` |  | Called on every edit. |
| `minRows` | `number` | `2` | Height when empty, in lines. |
| `maxRows` | `number` | `8` | Grows up to this many lines, then scrolls inside. |
| `limit` | `number` |  | Soft character limit. Typing past it is allowed and marks the field invalid. Pass maxLength for a hard stop. |
| `countFrom` | `number` | `20% of limit (min 10)` | How many characters before the limit the count appears. |
| `onModEnter` | `(value: string) => void` |  | Called on ⌘↵ (Ctrl+Enter off Mac). Enter alone still makes a new line. |
| `modEnterHint` | `string \| false` | `"to send"` | Words after the ⌘↵ keycaps, shown while focused. false hides the hint. |
| `footer` | `ReactNode` |  | Left side of the footer row, after the hint: a formatting note or attach button. |
| `actions` | `ReactNode` |  | Right end of the footer row, after the count: usually the send button. |
| `invalid` | `boolean` |  | Marks the field invalid. Going over limit does this on its own, and a Base UI Field's validation is picked up too. |
| `className` | `string` |  | Classes for the outer box. |
| `textareaClassName` | `string` |  | Classes for the textarea itself. |

### useAutosize

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The current text. Returns { fieldRef, twinRef, overflow } to size any textarea. |
| `options` | `{ minRows?: number; maxRows?: number }` | `{ minRows: 2, maxRows: 8 }` | The row limits. |

## Behavior

- Height comes from a hidden twin textarea, never from collapsing the real one to auto, so the page doesn't jump and the caret stays put. Width changes re-measure.
- Past maxRows it stops growing and scrolls inside; the server render uses minRows so the first paint already has the right height.
- The count shows only in the last stretch before the limit ("73/80"), turns red past it and sets aria-invalid, but never eats what you typed.
- ⌘↵ ignores IME composition, so confirming a Japanese or Chinese candidate with Enter never sends half a message.

## Motion

- Each new line grows the box over 100ms ease-out: fast enough to keep up with typing, long enough to not jolt.
- The count arrives from 4px below in 200ms on the expo ease-out and its digits roll; it leaves in 100ms.
- When ⌘↵ fires, the keycaps dip to 0.88 for 75ms and spring back, acknowledging the send where the eye already is.
- Reduced motion drops the height transition and the travel; the count fades only.

## Accessibility

- Built on the Base UI Input rendered as a textarea, so a Field.Label names it and Field.Error links itself; without a Field, give it aria-label or a label with htmlFor.
- A polite live region announces crossings (entering the last stretch, reaching the limit, going over), never each keystroke.
- The shortcut hint shows ⌘ on Mac and Ctrl elsewhere, and hides on touch screens where there is no keyboard to press it with.
