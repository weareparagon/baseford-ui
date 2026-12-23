# Drag Select

Rubber-band selection that scrolls at the edges and honors Shift and ⌘.

```bash
npx shadcn@latest add weareparagon/baseford-ui/drag-select
```

Source: [components/ui/drag-select.tsx](../components/ui/drag-select.tsx)

## Usage

```tsx
import { DragSelect, DragSelectArea, DragSelectCount, DragSelectItem } from "@/components/ui/drag-select";

<DragSelect value={selected} onValueChange={setSelected} onOpenItem={openFile} className="h-96">
  <DragSelectCount noun={["file", "files"]} />
  <DragSelectArea label="Files from OL-07 pass 1482">
    {files.map((f) => (
      <DragSelectItem key={f.id} value={f.id} label={f.name}>
        <FileTile file={f} />
      </DragSelectItem>
    ))}
  </DragSelectArea>
</DragSelect>
```

## Props

### DragSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` |  | Selected item values. Controlled. |
| `defaultValue` | `string[]` | `[]` | Starting selection when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` |  | Called whenever the selection changes, live while the marquee grows. |
| `onOpenItem` | `(value: string) => void` |  | Double-click or Enter on an item. |
| `disabled` | `boolean` | `false` | No selecting by pointer or keyboard. |

### DragSelectArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Names the listbox, e.g. "Files in WO-2231". |
| `gridClassName` | `string` | `"grid-cols-[repeat(auto-fill,minmax(96px,1fr))]"` | Classes for the grid inside the scroll area. Any layout works; keyboard columns are read from it. |

### DragSelectItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique within the area. |
| `label` (required) | `string` |  | The option's accessible name. |

### DragSelectCount

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `noun` | `[singular: string, plural: string]` | `["item", "items"]` | "3 files selected", or the total ("24 files") when nothing is. |

### useDragSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(returns)` | `{ selected: string[]; total: number; clear(): void; selectAll(): void }` |  | For toolbars that act on the selection. Call inside DragSelect. |

## Behavior

- A press becomes a marquee after 4px, from empty space or on top of items, so a click still selects one item. Click empty space to clear; Shift-click selects a range from the last item you chose; ⌘ or Ctrl-click toggles one.
- Holding Shift when the drag starts adds to the selection; ⌘ or Ctrl toggles everything the marquee touches. Escape mid-drag restores the selection from before it began.
- Near the top or bottom edge the area scrolls itself, faster the closer you get, and the marquee stays pinned to the content so it keeps growing.
- Fingers scroll rather than draw a marquee: on touch a tap toggles an item, and the corner checks are always shown.

## Motion

- The marquee fades in over 80ms and out over 120ms; its box tracks the pointer directly, with no easing, because lag reads as broken.
- Items change state as the marquee crosses them, and each corner check draws its tick in 220ms on the expo ease-out. The count rolls rather than jumps.
- Reduced motion keeps the marquee and the live selection but drops the fades, the tick drawing and the rolling digits.

## Accessibility

- A multi-select listbox of options with aria-selected and a single tab stop. Arrow keys move in two dimensions, Home and End jump to the ends.
- Space toggles, Shift with an arrow extends the range from the anchor, ⌘ or Ctrl+A selects all, Escape clears, Enter opens.
- DragSelectCount is a polite status, so the new count is read out after a drag or a key press.
