# Tag Input

Chips from Enter, comma or paste; duplicates flash the one already there.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tag-input
```

Source: [components/ui/tag-input.tsx](../components/ui/tag-input.tsx)

## Usage

```tsx
import { TagInput } from "@/components/ui/tag-input";

<TagInput label="Tags" defaultValue={["hydraulics", "aog"]} />

// Normalize, validate and cap.
<TagInput
  label="Tags"
  value={tags}
  onValueChange={setTags}
  max={8}
  normalize={(s) => s.trim().toLowerCase().replace(/\s+/g, "-")}
  validate={(t) => (/^[a-z0-9-]+$/.test(t) ? null : "Use letters, numbers and hyphens")}
/>
```

## Props

### TagInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` |  | Controlled tags. Pair with onValueChange. |
| `defaultValue` | `string[]` | `[]` | Uncontrolled starting tags. |
| `onValueChange` | `(tags: string[]) => void` |  | Called when tags are added or removed. |
| `label` | `ReactNode` |  | Visible label, linked to the text box; also names the list of chips. |
| `description` | `ReactNode` |  | One line under the field. A validation message takes its place. |
| `error` | `ReactNode` |  | An error from outside, such as the server. |
| `placeholder` | `string` | `"Add a tag"` | Shown only while there are no tags. |
| `max` | `number` | `Infinity` | Most tags allowed. A count appears in the corner within two of it. |
| `normalize` | `(raw: string) => string` | `trim` | Cleans typed text before it becomes a tag. |
| `validate` | `(tag: string) => string \| null` |  | Return a message to reject a tag; the text stays in the field to fix. |
| `caseSensitive` | `boolean` | `false` | Whether Design and design count as different tags. |
| `addOnBlur` | `boolean` | `true` | Turn leftover text into a tag when focus leaves the field. |
| `disabled` | `boolean` | `false` | Dims the field and ignores input. |
| `readOnly` | `boolean` | `false` | Shows the tags without remove buttons. |
| `name` | `string` |  | Submits the tags as one comma-separated hidden input. |
| `inputProps` | `ComponentProps<"input">` |  | Attributes for the text box, such as autoFocus or aria-*. |

## Behavior

- Enter and comma commit. A pasted list splits on commas, semicolons, tabs and newlines, skips duplicates and blanks, and leaves anything rejected in the field.
- The first Backspace in an empty field selects the last chip (it inverts); the second removes it and hands focus back to the field, so holding Backspace can't wipe every tag.
- A duplicate isn't added: the existing chip flashes the warning tint and bumps, and the text clears. Going past max flashes the counter and says how to make room.
- Long tags truncate inside their chip; the field wraps onto more lines rather than scrolling sideways.

## Motion

- Chips pop in from 0.8 with a 2px blur on the pop spring and leave in 120ms; the rest glide into their new places on the snappy spring, and the text box travels with them.
- A duplicate bumps the existing chip to 1.1 and back in 360ms on the expo ease-out, with a 650ms tint.
- Reduced motion turns off layout travel and the bump and keeps 120ms fades; the tint still flashes, so the signal survives.

## Accessibility

- One tab stop: the text box. Left arrow or Backspace at the start moves onto the chips; arrows, Home and End move between them; Backspace or Delete removes; Escape returns to the field.
- Chips are a labeled list; each remove button is named Remove react.
- A polite live region announces Added, Removed and already-added, and validation messages are linked with aria-describedby.
