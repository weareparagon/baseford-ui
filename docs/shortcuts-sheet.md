# Shortcuts Sheet

Press ? for every shortcut; press any shortcut and its row lights up.

```bash
npx shadcn@latest add weareparagon/baseford-ui/shortcuts-sheet
```

Source: [components/ui/shortcuts-sheet.tsx](../components/ui/shortcuts-sheet.tsx)

## Usage

```tsx
import { ShortcutsSheet, ShortcutsSheetTrigger } from "@/components/ui/shortcuts-sheet";

<ShortcutsSheet
  groups={[
    { heading: "General", shortcuts: [{ keys: "mod+k", label: "Open command menu" }, { keys: "?", label: "Show shortcuts" }] },
    { heading: "Alarms", shortcuts: [{ keys: "a", label: "Acknowledge alarm" }, { keys: "j", label: "Next alarm" }] },
  ]}
>
  <ShortcutsSheetTrigger />
</ShortcutsSheet>
```

## Props

### ShortcutsSheet

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` (required) | `{ heading, shortcuts: { keys, label, keywords? }[] }[]` |  | Areas of the app and their shortcuts. keys uses Kbd's syntax: "mod+k", "g i", "shift+?". |
| `hotkey` | `string \| false` | `"?"` | Opens and closes the sheet; never fires while typing in a field. |
| `hotkeyTarget` | `RefObject<HTMLElement>` |  | Scope the hotkey to an element. |
| `platform` | `"mac" \| "other"` |  | Write keys for this platform. Defaults to the reader's. |
| `platformToggle` | `boolean` | `true` | Show the Mac / Windows switch. |
| `title` | `string` | `"Keyboard shortcuts"` | Heading and accessible name. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open) => void` |  | Controlled or uncontrolled open state. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Render inside this element instead of the body. |

### ShortcutsSheetTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Keyboard shortcuts"` | Button text. |
| `shortcut` | `string` | `"?"` | The key shown beside it. |

## Behavior

- Focus starts on the sheet, not the search, so pressing a shortcut lights its row, presses its caps and scrolls it into view. Holding ⌘ alone presses every ⌘ cap, showing what's available with it.
- A row lights only for its exact keys: ⌘↵ finds Send comment, not Open issue.
- Listed shortcuts stop at the sheet while it's open, so trying one doesn't run it underneath. Escape and the opening key still close it.
- Search matches labels, headings, keywords and key names in either spelling ("cmd", "ctrl", "shift"). / jumps to the field; Escape clears a search before it closes.
- Two columns from 560px, one below; on narrow sheets the search and platform switch share a row.

## Motion

- Opened with ? it appears on the same frame; from the button it settles from 0.98 and 4px in 220ms on the expo ease-out and leaves in 140ms.
- A lit row fades its wash in 50ms and out in 150ms; caps drop 1px as in Kbd. The platform pill slides on the snappy spring.
- Reduced motion keeps the washes and color changes and drops scale, travel, the pill slide and smooth scrolling.

## Accessibility

- A modal dialog named by its title. Each area is a labeled section with a list; shortcuts are read as words ("Command Shift L", "G, then I").
- The platform switch is a toggle group labeled Show shortcuts for. A polite status announces how many shortcuts match a search.
