# Workspace Switcher

Searchable workspace menu with number shortcuts, pending switches and a rolling trigger.

```bash
npx shadcn@latest add weareparagon/baseford-ui/workspace-switcher
```

Source: [components/ui/workspace-switcher.tsx](../components/ui/workspace-switcher.tsx)

## Usage

```tsx
import { WorkspaceSwitcher } from "@/components/ui/workspace-switcher";

<WorkspaceSwitcher
  workspaces={[
    { id: "dcn", name: "DC-North", plan: "Primary", detail: "Halls 1 to 4" },
    { id: "dcs", name: "DC-South", plan: "Primary", detail: "Halls 1 to 2" },
  ]}
  value={siteId}
  onValueChange={(id) => switchSite(id)} // return the promise to show it pending
  onCreate={(name) => openCreateDialog(name)}
  shortcut="alt"
/>
```

## Props

### WorkspaceSwitcher

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `workspaces` (required) | `Workspace[]` |  | { id, name, plan?, detail?, logo?, disabled? }. Order sets the 1–9 shortcuts. |
| `value` | `string` |  | The current workspace id. Pair with onValueChange to control it. |
| `defaultValue` | `string` | `first workspace` | The starting workspace when uncontrolled. |
| `onValueChange` | `(id: string, workspace: Workspace) => void \| Promise<unknown>` |  | Return a promise to show the switch as pending; a rejection puts the previous workspace back and says so. |
| `onCreate` | `(name: string) => void` |  | Adds a create row. Receives the typed search, so “Create ‘Design ops’” arrives prefilled. |
| `shortcut` | `"mod" \| "alt" \| "ctrl" \| false` | `"mod"` | Modifier for the 1–9 shortcuts. Browsers keep ⌘1–9 for their tabs, so web apps want alt or ctrl. |
| `compact` | `boolean` | `false` | One 32px line without the plan, for a top bar. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where the popup portals to. Defaults to document.body. |
| `disabled` | `boolean` | `false` | Dims the trigger and turns off the shortcuts. |

### WorkspaceLogo

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `workspace` (required) | `Workspace` |  | Draws its image, your mark on a solid tile, or its first letter on a neutral one. |
| `size` | `number` | `20` | Pixel size; the radius follows it. |

## Behavior

- The trigger shows where you are going the moment you choose, with a spinner over the mark until onValueChange settles; a rejection rolls back and reads “Couldn’t switch. Try again” for 4 seconds.
- Number shortcuts work from anywhere on the page, but never while someone is typing in another field; they are hidden on touch screens, where they can't be pressed.
- Search filters by name as you type and keeps a create row at the end, prefilled with the query; an exact name match hides it so duplicates are not one Enter away.
- Long names truncate in the list and the trigger; the plan never pushes the name out.

## Motion

- The trigger rolls like a drum: the new workspace arrives from below when it sits lower in the list and from above when higher, 12–14px with a 2px blur that clears, 320ms on the expo ease-out; the old one leaves the opposite way in 200ms.
- The popup grows from the trigger (scale 0.96, 4px) in 180ms and closes in 120ms. One highlight glides between rows on the follow spring and jumps for arrow keys and filtering.
- The current workspace's tick draws in 280ms. Reduced motion swaps the roll for a 150ms crossfade and drops scale, travel and the draw.

## Accessibility

- A combobox trigger named “Workspace: DC-North. Switch workspace”, opening a listbox with its search input focused; arrows move, Enter switches, Escape closes and returns focus.
- aria-busy on the trigger while a switch is pending, and a polite live region announces “Switched to Hall 2” or the failure.
- Logos are decorative; names carry the meaning. Shortcut hints are visible in every row.
