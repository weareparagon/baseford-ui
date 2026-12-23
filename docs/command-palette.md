# Command Palette

⌘K opens it on the same frame, ranks matches and runs async commands in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/command-palette
```

Source: [components/ui/command-palette.tsx](../components/ui/command-palette.tsx)

## Usage

```tsx
import { CommandPalette, CommandPaletteTrigger } from "@/components/ui/command-palette";

<CommandPalette
  groups={[
    {
      heading: "Actions",
      items: [
        { id: "ack", label: "Acknowledge alarm", shortcut: "a", onSelect: acknowledge },
        { id: "failover", label: "Fail over CRAH-03 to CRAH-04", onSelect: () => api.failover("CRAH-03") },
      ],
    },
    { heading: "Go to", items: [{ id: "alarms", label: "Alarms", onSelect: () => router.push("/alarms") }] },
  ]}
>
  <CommandPaletteTrigger />
</CommandPalette>
```

## Props

### CommandPalette

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` (required) | `CommandGroup[]` |  | { heading, items } in the order to show them before anything is typed. |
| `open` | `boolean` |  | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled initial state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when it opens or closes. |
| `hotkey` | `string \| false` | `"mod+k"` | Opens and closes it. ⌘K on a Mac, Ctrl K elsewhere. |
| `hotkeyTarget` | `RefObject<HTMLElement>` |  | Scope the hotkey to an element. The event stops there, so a page-wide ⌘K doesn't also fire. |
| `placeholder` | `string` | `"Search or jump to…"` | Placeholder, and the input's accessible name without the ellipsis. |
| `recent` | `string[]` |  | Controlled recent item ids, newest first. |
| `defaultRecent` | `string[]` | `[]` | Uncontrolled starting recents. |
| `onRecentChange` | `(ids: string[]) => void` |  | Persist recents wherever you keep preferences. |
| `recentLimit` | `number` | `4` | How many recent items show. 0 turns recents off. |
| `onSelect` | `(item: CommandItem) => void` |  | Called for every item that runs successfully. |
| `loading` | `boolean` | `false` | Results are still arriving: the search icon becomes a spinner after 150ms. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Render inside this element instead of the body. |
| `label` | `string` | `"Command palette"` | Accessible name of the dialog. |
| `footer` | `ReactNode` |  | Right side of the footer: a scope, a help link. |

### CommandItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable id, used for recents. |
| `label` (required) | `string` |  | What the row says and what matching highlights. |
| `icon` | `ReactNode` |  | 16px icon. |
| `hint` | `string` |  | Secondary text after the label. Searchable, and truncates before the label. |
| `keywords` | `string[]` |  | More words that find it. |
| `shortcut` | `string` |  | Shown on the right. Modifier shortcuts also run it while the palette is open. |
| `onSelect` | `() => void \| Promise<unknown>` |  | Return a promise to keep the palette open with a spinner; reject with an Error to show its message in the row. |
| `keepOpen` | `boolean` | `false` | Stay open after running, for toggles. |
| `disabled` | `boolean` | `false` | Shown, skipped by the keyboard, never run. |

### CommandPaletteTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Search or jump to…"` | The field-like button's text. |
| `shortcut` | `string \| false` | `"mod+k"` | The keys shown at the right. Hidden on touch. |

### useCommandSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(groups, query, { recent })` | `CommandSection[]` |  | The ranking on its own: sections sorted by best match, each entry with the label ranges to highlight. |

## Behavior

- Every word of the query must land in the label, keywords or hint; the start of a word scores highest. With no plain match, the query is tried as an acronym ("ghi" finds Sync GitHub issues) but scattered letters never count.
- Groups re-order so the one holding the best answer comes first; within a group, equal scores keep the order you gave.
- An async command keeps the palette open with a spinner in its row and in the field, then closes. A rejection writes the error's message where the hint was and leaves it highlighted, so Enter retries.
- With an empty query, recent items come first under Recent and are not repeated in their own groups.

## Motion

- Opened or closed from the keyboard it appears and vanishes on the same frame. From the pointer it settles from 0.98 and 4px up in 180ms on the expo ease-out and leaves in 120ms.
- One highlight serves the whole list: it glides after the pointer on the follow spring (650/45) and jumps for arrow keys and typing.
- The list eases to its new height in 150ms as results filter, so the footer doesn't snap. Reduced motion drops the scale, travel and height ease.

## Accessibility

- A modal dialog labeled Command palette containing a combobox input and a listbox; the highlighted option is announced through aria-activedescendant while focus stays in the field.
- ↑↓ move, Enter runs, Escape closes and returns focus to whatever opened it. A polite status announces the result count, work in progress and failures.
- Shortcuts in rows are read as words ("Command Shift D"), not glyphs.
