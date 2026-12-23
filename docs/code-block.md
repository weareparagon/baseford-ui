# Code Block

Highlighted code with a sticky gutter, wrap that hangs its indent, and folding.

```bash
npx shadcn@latest add weareparagon/baseford-ui/code-block
```

Source: [components/ui/code-block.tsx](../components/ui/code-block.tsx)

## Usage

```tsx
import { CodeBlock } from "@/components/ui/code-block";

<CodeBlock
  filename="gateway/src/spindle.ts"
  code={source}
  highlightLines={[[17, 28]]}
/>
```

## Props

### CodeBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` (required) | `string` |  | The source. One trailing newline is dropped so files don't end on an empty line. |
| `lang` | `string` |  | Language name, alias or extension ("ts", "bash", "yml"). Falls back to the filename's extension, then plain text. |
| `filename` | `string` |  | Shown in the header. The directory truncates before the file name does. |
| `lineNumbers` | `boolean` | `true` | A gutter that stays put while long lines scroll sideways. |
| `startLine` | `number` | `1` | The first line's number, for excerpts from the middle of a file. |
| `highlightLines` | `Array<number \| [number, number]>` |  | Lines to mark with a wash and an edge bar, as numbers or inclusive ranges. |
| `wrap` | `boolean` |  | Controlled wrapping. Pair with onWrapChange. |
| `defaultWrap` | `boolean` | `false` | Initial wrapping when uncontrolled. |
| `onWrapChange` | `(wrap: boolean) => void` |  | Called when the wrap toggle is pressed. |
| `maxLines` | `number \| false` | `16` | Blocks more than four lines longer than this fold to it. false never folds. |
| `expanded` | `boolean` |  | Controlled folding state. |
| `defaultExpanded` | `boolean` | `false` | Start unfolded. |
| `onExpandedChange` | `(expanded: boolean) => void` |  | Called when Show more or Show less is pressed. |
| `copyable` | `boolean` | `true` | Hide the copy button for code that isn't meant to be run. |

### CodeLines

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `lines` (required) | `CodeToken[][]` |  | Output of tokenize(code, resolveLanguage(lang, filename)). Renders just the <code>, for building your own frame. |
| `lineNumbers` | `boolean` | `true` | Sticky, unselectable line numbers. |
| `startLine` | `number` | `1` | The first line's number. |
| `highlight` | `Set<number>` |  | Line numbers to mark. lineSet() builds one from ranges. |
| `wrap` | `boolean` | `false` | Wrap long lines with a hanging indent. |

## Behavior

- A block only folds when at least five lines would be hidden; folding away two lines costs more than it saves. Show less scrolls the block's top back into view if it had gone off screen.
- Selecting and copying by hand gives exactly the source: line numbers are unselectable and blank lines survive the copy.
- Wrapped lines hang two columns past their own indent, so a long call still reads as one statement.
- Long lines scroll sideways under a sticky gutter, with a fade at the right edge while there's more; the scroller only joins the tab order when it actually overflows.
- Colors are monochrome steps of the foreground, exposed as --sh-* variables so a product can retheme the tokens.

## Motion

- Folding animates the height over 340ms on the in-out quart; the cut edge's fade dissolves over 300ms as the rest arrives.
- The Show more label swaps in place (220ms, 8px travel, 2px blur) while the chevron turns over; the wrap icon's middle line redraws into a return arrow in 340ms.
- Reduced motion folds and unfolds instantly and keeps only short opacity changes.

## Accessibility

- A figure captioned by its header. Wrap is a pressed-state toggle; Show more is a button with aria-expanded pointing at the code.
- When the code overflows sideways, the scroller is focusable and named, so arrow keys can scroll it.
- Icon buttons have names and tooltips; copying is announced by the copy button's live region.
