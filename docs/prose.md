# Prose

Token-only typography for rendered rich text, with section links and code copy.

```bash
npx shadcn@latest add weareparagon/baseford-ui/prose
```

Source: [components/ui/prose.tsx](../components/ui/prose.tsx)

## Usage

```tsx
import { Prose } from "@/components/ui/prose";

// Children from MDX or a markdown renderer
<Prose>
  <RunbookContent />
</Prose>

// Or sanitized HTML from a CMS, at a size that fits where it lives
<Prose size="sm" html={note.bodyHtml} />
```

## Props

### Prose

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | Rendered content: headings, paragraphs, lists, code, quotes, tables, figures, details. |
| `html` | `string` |  | Rendered HTML instead of children. Sanitize it first; it's inserted as is. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 13.5px for comments and descriptions in product UI, 15px for docs, 17px for long reads. The whole rhythm scales with it. |
| `measure` | `boolean` | `true` | Caps line length at about 68 characters. |
| `anchors` | `boolean` | `true` | Shows a copy-link button after h2–h4 headings on hover. |
| `copyCode` | `boolean` | `true` | Shows a copy button on code blocks on hover or focus; ⌘C / Ctrl+C on a focused block copies all of it. |
| `autoIds` | `boolean` | `true` | Gives h2–h4 without an id a unique one from their text, so they can be linked to. |

## Behavior

- Every rule is wrapped in :where(), so it has zero specificity: a class you put on any element inside wins without !important. Colors, borders and fonts are tokens, including sugar-high's syntax colors, so highlighted code follows the theme.
- The flow space, heading steps, code size and line height are one set of custom properties per size, so switching size rescales the whole page in proportion.
- Content that arrives later (a streamed reply, a lazy section) is watched and gets the same treatment: ids, focusable code blocks, table roles and image fades. Only attributes are ever set, never structure, so React-rendered children aren't disturbed.
- Wide tables and long code lines scroll inside their own box instead of widening the page; images keep their aspect from width and height, and a failed image keeps a quiet placeholder with its alt text.

## Motion

- Section links and the code copy button fade and scale in from 90% over 140ms, and linger for 160ms after the pointer leaves, so you can travel onto them. The link icon swaps to a tick with a 2px blur that clears.
- Images fade in over 320ms and settle from 101.5% scale over 500ms on the expo ease-out; details chevrons turn 90° in 200ms, and the body opens by height over 240ms where the browser supports it.
- External links' arrows nudge 1px up and right on hover. Reduced motion keeps the fades and drops the scale and nudges.

## Accessibility

- Code blocks and overflowing tables are focusable, because a scroll region has to be reachable by keyboard. A focused block shows its copy button, and ⌘C / Ctrl+C with nothing selected copies it, announced by a live region.
- Tables scroll horizontally with display: block, so their table, row and cell roles are set explicitly to keep them readable to screen readers.
- Section links are a pointer convenience, so they stay out of the tab order; headings get ids, so a table of contents or keyboard navigation can reach them. Copying a link is announced.
- Links that open a new tab get an arrow, and headings keep scroll-margin so anchors land below a sticky header.
