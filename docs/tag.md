# Tag

Removable chips that fold away, close the gap and hand focus on.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tag
```

Source: [components/ui/tag.tsx](../components/ui/tag.tsx)

## Usage

```tsx
import { Tag, TagGroup } from "@/components/ui/tag";

<TagGroup label="Labels">
  {labels.map((l) => (
    <Tag key={l.id} dot tone={l.tone} onClick={() => filterBy(l)} onRemove={() => removeLabel(l.id)}>
      {l.name}
    </Tag>
  ))}
</TagGroup>

<Tag avatar={{ name: "Rosa Okafor" }} onRemove={unassign} />
```

## Props

### Tag

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | The label. Truncates past maxWidth with the full text in its tooltip. Defaults to the avatar's name. |
| `dot` | `boolean` | `false` | A leading dot in the tone. |
| `tone` | `"neutral" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | Color of the dot. Semantic tones are for meaning only. |
| `avatar` | `{ name: string; src?: string }` |  | A person or team, drawn flush with the pill's left curve. |
| `icon` | `ReactNode` |  | A leading icon at 14px (12px in sm). |
| `size` | `"sm" \| "md"` | `"md"` | 24 or 28px tall. |
| `onRemove` | `() => void` |  | Shows the remove button; Backspace or Delete on the tag does the same. |
| `removeLabel` | `string` | `"Remove <label>"` | Accessible name for the remove button. |
| `onClick` | `(event) => void` |  | Makes the tag a button: filter by it, open it, edit the value. |
| `href` | `string` |  | Makes the tag a link. |
| `disabled` | `boolean` | `false` | Dimmed, not clickable, no remove button. |
| `maxWidth` | `number` | `200` | Longest the label grows before truncating, in px. |

### TagGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Names the list: "Labels", "Assignees", "Filters". |
| `empty` | `ReactNode` |  | Shown in place of the tags when there are none. |
| `children` | `Tag[]` |  | Tags with stable keys, so removals animate and focus can move. |

## Behavior

- Removing a tag that has focus moves focus to the next tag, or the previous one at the end, or the group when it was the last; a pointer removal leaves focus alone.
- A clickable tag lights up only when its body is hovered; hovering the remove button lights just the button, so it's clear which one a click will do.
- Long labels truncate at maxWidth and keep the full text in a native tooltip. Wrapped rows reflow as tags come and go.
- Tags joining a group pop in (an undo puts one back where it was); a tag rendered on its own is simply there, with no mount animation.

## Motion

- A removed tag shrinks to 0.85 with a 2px blur and fades in 140ms; the rest slide over on the snappy spring rather than jumping.
- Tags arriving in a group scale up from 0.85 on the pop spring. Presses scale the pill to 0.97 and the remove button to 0.9.
- Reduced motion swaps all of it for 100–120ms fades, with no slide.

## Accessibility

- TagGroup is a labeled list. Arrow keys move focus from tag to tag, Home and End jump to the ends, and Tab still reaches every control.
- Backspace and Delete remove the focused tag, advertised with aria-keyshortcuts on the remove button, which is also a real button named "Remove bug".
- The remove button draws at 16–20px and grows to a 44px target on touch.
