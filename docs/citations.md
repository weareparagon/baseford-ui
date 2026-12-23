# Citations

Numbered source pills that preview on hover and light their list row.

```bash
npx shadcn@latest add weareparagon/baseford-ui/citations
```

Source: [components/ui/citations.tsx](../components/ui/citations.tsx)

## Usage

```tsx
import { Citations, Citation, CitationSources } from "@/components/ui/citations";

<Citations sources={reply.sources}>
  <p>
    VMC-04 stopped on a spindle overload at 14:07Z
    <Citation id="alarm-log" />.
  </p>
  <CitationSources />
</Citations>
```

## Props

### Citations

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sources` (required) | `CitationSource[]` |  | Every cited source, in numbering order: { id, url, title, snippet?, favicon?, siteName?, meta? }. |
| `...rest` | `div props` |  | Spread onto the wrapper. |

### Citation

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string \| string[]` |  | The source it points to, or several for one claim. Unknown ids render nothing. |
| `delay` | `number` | `250` | Milliseconds of hover before the preview opens. |
| `closeDelay` | `number` | `120` | Milliseconds before it closes after the pointer leaves. |

### CitationSources

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `number` | `3` | Rows shown before Show more. A single extra row is shown rather than hidden. |
| `title` | `string` | `"Sources"` | The list heading. |

## Behavior

- Hovering or focusing a pill lights its row in the list; hovering a row lights every pill that cites it, so a reader can find where a source was used.
- A claim with several sources shows its first number and +N, and the preview stacks each source, clamped tighter so it stays short.
- A citation whose id isn't in sources renders nothing: no source, no claim of one.
- Favicons that are missing or fail become the site's first letter on a tile of the same size, so rows never jump.

## Motion

- Previews grow from the pill in 160ms on the expo ease-out and fade out in 100ms.
- One highlight glides between list rows on the follow spring, whether the pointer is on the row or on a pill in the text.
- Show more opens with grid rows over 240ms on the in-out quart. Reduced motion keeps the highlight but jumps it, and drops the scale and the row expansion.

## Accessibility

- Pills are links named Source 2: title (opens in a new tab); they open the source, and the preview is a visual extra.
- Focus opens the preview like hover does; Escape closes it and focus stays on the pill.
- The list is a labeled section with an ordered list; hidden rows are inert until shown, and Show more reports aria-expanded.
