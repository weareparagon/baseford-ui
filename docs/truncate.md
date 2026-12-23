# Truncate

Cuts text at the end or middle and unfolds it in place when cut.

```bash
npx shadcn@latest add weareparagon/baseford-ui/truncate
```

Source: [components/ui/truncate.tsx](../components/ui/truncate.tsx)

## Usage

```tsx
import { Truncate, TruncateGroup } from "@/components/ui/truncate";

<Truncate>{workOrder.title}</Truncate>

// File names and paths: cut in the middle so the extension or last folder survives.
<TruncateGroup>
  {files.map((f) => (
    <button key={f.id} className="flex min-w-0 flex-col">
      <Truncate position="middle">{f.name}</Truncate>
      <Truncate position="middle" className="text-fg-3">{f.path}</Truncate>
    </button>
  ))}
</TruncateGroup>
```

## Props

### Truncate

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `string` |  | The full text. It's what screen readers read and what copying gives you, however it's cut. |
| `position` | `"end" \| "middle"` | `"end"` | Where the ellipsis goes. Middle keeps the end whole: the extension, the file in a path, the last characters of an ID. |
| `tail` | `number \| "auto"` | `"auto"` | Middle only: characters kept after the ellipsis. Auto keeps a path's last segment, an extension plus six characters, or an ID's last few. |
| `lines` | `number` | `1` | End only: clamp to this many lines. |
| `reveal` | `"inline" \| "tooltip" \| "none"` | `"inline"` | How the full text appears when cut: unfolded in place over the original, a tooltip above, or not at all. |
| `delay` | `number` | `400` | Milliseconds of hover before revealing. Inside a TruncateGroup, the group's delay. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where to portal the reveal. Defaults to document.body. |
| `onTruncatedChange` | `(truncated: boolean) => void` |  | Called when the text starts or stops being cut off. |

### TruncateGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `number` | `400` | Hover time before the first reveal in the group. |
| `timeout` | `number` | `400` | Once a reveal closes, neighbors hovered within this many milliseconds open instantly. |

### useIsTruncated

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `deps` | `unknown[]` | `[]` | Re-measure when these change. Returns { ref, truncated } for any element with overflow hidden. |

## Behavior

- Measured, never guessed: a ResizeObserver and the web-font load both re-measure, and the reveal is disabled whenever everything fits, so short names never get a tooltip.
- Middle cuts are placed on the rendered glyphs with a Range, not by CSS: the head is clipped at a grapheme boundary right against the ellipsis, trailing spaces are dropped, and emoji are never split.
- The DOM keeps the whole string, so selecting and copying a cut name gives the real name; the ellipsis itself isn't selectable.
- Middle truncation fills the width it's given. Its flex parent needs min-w-0, as any truncation does. If the tail alone is wider than the space, the tail is cut at its end too.
- Touch has no hover, so on phones the full text is for screen readers only. Put anything people must read in full somewhere that wraps.

## Motion

- The inline reveal sits exactly over the original, offset by its own padding and border, in the original's font, color and tracking. It unfolds with a clip-path that starts at the original's width and opens to full size over 240ms on the expo ease-out, with opacity in 120ms, so the text appears to continue past its edge.
- Clamped paragraphs unfold downward the same way. Leaving is a 100ms fade.
- Inside a TruncateGroup the first reveal waits 400ms, then neighbors open instantly and without animation, like a file browser.
- Reduced motion drops the unfold and the tooltip's scale; the text still appears in place.

## Accessibility

- Screen readers get the full text from a visually hidden copy; the cut version is aria-hidden, and the reveal itself is aria-hidden so nothing is read twice.
- Tabbing onto the row, link or option that holds the text unfolds its first cut text (the name, not the path) while it has focus-visible, and closes on blur or Escape.
- The reveal ignores the pointer, so clicks go straight to the row underneath.
