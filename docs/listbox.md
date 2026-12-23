# Listbox

An inline list where the choice slides between rows and picks merge into blocks.

```bash
npx shadcn@latest add weareparagon/baseford-ui/listbox
```

Source: [components/ui/listbox.tsx](../components/ui/listbox.tsx)

## Usage

```tsx
import { Listbox, ListboxGroup, ListboxItem } from "@/components/ui/listbox";

<Listbox aria-label="Display times in" defaultValue="UTC" className="h-64">
  <ListboxGroup label="Ground stations">
    <ListboxItem value="Arctic/Longyearbyen" hint="UTC+1">Svalbard (SVB)</ListboxItem>
    <ListboxItem value="America/Anchorage" hint="UTC−9">Fairbanks (FBK)</ListboxItem>
  </ListboxGroup>
</Listbox>

// Several at once
<Listbox multiple aria-label="Visible columns" value={columns} onValueChange={setColumns}>
  …
</Listbox>
```

## Props

### Listbox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `multiple` | `boolean` | `false` | Pick several. Click toggles, Shift-click and Shift-arrows extend, ⌘A selects all. |
| `value` | `string \| null  ·  string[] when multiple` |  | The choice, when controlled. |
| `defaultValue` | `string \| null  ·  string[] when multiple` |  | The initial choice, when uncontrolled. |
| `onValueChange` | `(value) => void` |  | Called with the new value: a string (or null) for single, an array for multiple. |
| `empty` | `ReactNode` | `"Nothing here yet"` | Shown when there are no rows. |
| `aria-label / aria-labelledby` | `string` |  | Name the list; it has no visible label of its own. |
| `className` | `string` |  | Set a height (h-64) to make it scroll; section headings stick. |

### ListboxGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | Section heading. Sticks while its rows scroll and names the group for screen readers. |

### ListboxItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What choosing this row sets. |
| `children` (required) | `ReactNode` |  | The row's label. |
| `label` | `string` |  | Text for typeahead when children aren't plain text. |
| `description` | `ReactNode` |  | A quieter second line. |
| `hint` | `ReactNode` |  | Right-aligned mono meta: an offset, a count, a shortcut. |
| `icon` | `ReactNode` |  | Decorative icon before the label. |
| `disabled` | `boolean` | `false` | Shown, skipped by the keyboard, never picked (and never toggled by select all). |

## Behavior

- Single: selection follows focus, so arrows and typing choose as they move, like a native list. Multiple: focus and selection are separate; Space toggles, Shift extends from the last row clicked.
- Contiguous picks merge into one block with corners only at its ends, so a run reads as a run.
- Opens scrolled to the choice; keyboard moves scroll the row into view below the sticky heading, never the page.
- Typeahead builds a prefix for 500ms; pressing the same letter again cycles through its matches. Matching ignores case and accents.

## Motion

- Single: one pill slides to the chosen row on the snappy spring (520/38) for clicks and jumps instantly for keys, where motion would read as lag; the tick draws in 220ms.
- Multiple: checkboxes squash to 0.88 while pressed and draw their tick in 200ms; merged corners ease over 150ms.
- Reduced motion drops the slide, squash and path draws; the state changes arrive at once.

## Accessibility

- role listbox with aria-multiselectable, rows are options with aria-selected and aria-disabled, sections are labeled groups.
- One tab stop: the list hands focus to the chosen (or first) row, then remembers the last focused row. Arrows, Home, End, typeahead, Space and Enter work as the listbox pattern describes.
- Selection shows as a tick or checkbox as well as a fill, so it never rests on color alone.
