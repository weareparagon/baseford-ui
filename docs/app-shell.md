# App Shell

Header, sidebar and page on one grid; the sidebar folds to a rail or a sheet.

```bash
npx shadcn@latest add weareparagon/baseford-ui/app-shell
```

Source: [components/ui/app-shell.tsx](../components/ui/app-shell.tsx)

## Usage

```tsx
import {
  AppShell, AppShellHeader, AppShellSidebar,
  AppShellMain, AppShellSidebarTrigger,
} from "@/components/ui/app-shell";

// The shell fills its parent: give that the viewport's height.
<div className="h-dvh">
  <AppShell collapsible="icon" defaultSidebarOpen={saved} onSidebarOpenChange={save}>
    <AppShellHeader>
      <header className="flex h-11 items-center gap-2 border-b border-line px-2">
        <AppShellSidebarTrigger />
        <span>Code enforcement</span>
      </header>
    </AppShellHeader>
    <AppShellSidebar aria-label="Sections">
      <SectionNav />
    </AppShellSidebar>
    <AppShellMain>{children}</AppShellMain>
  </AppShell>
</div>
```

## Props

### AppShell

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sidebarOpen` | `boolean` |  | Whether the docked sidebar is at its full width. False hides it, or folds it to the rail. Controlled. |
| `defaultSidebarOpen` | `boolean` | `true` | Docked sidebar on first render when uncontrolled. |
| `onSidebarOpenChange` | `(open: boolean) => void` |  | Called when the docked sidebar is shown or hidden. The sheet's own open state is not reported, so this is safe to save. |
| `sidebarWidth` | `number` | `232` | Width of the sidebar in px. As a sheet it never covers the last 48px of the shell. |
| `collapsible` | `"offcanvas" \| "icon"` | `"offcanvas"` | What hiding the docked sidebar does: slide it away entirely, or fold it down to a rail of icons. |
| `railWidth` | `number` | `48` | Width of the icon rail in px, when collapsible is "icon". |
| `overlayBelow` | `number` | `640` | Shell width, in px, under which the sidebar stops pushing the page and becomes a sheet over it. |
| `sidebarSpan` | `"body" \| "full"` | `"body"` | The sidebar sits between the header and footer, or runs the full height beside them. |
| `shortcut` | `string \| false` | `"b"` | Toggles the sidebar with ⌘ or Ctrl held. False listens for nothing. |
| `skipLabel` | `string` | `"Skip to content"` | Text of the link that jumps past the header and sidebar. |

### AppShellHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The row across the top. A slot: put your top bar in it. |

### AppShellSidebar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Sidebar"` | Names the landmark, and the dialog while it is a sheet. |
| `className` | `string` |  | Applied to the scrolling inner column, which keeps its full width while the edge travels. |
| `data-collapsed` | `attribute` |  | Present while folded to the rail. The sidebar is the `sidebar` group, so children style from it: group-data-collapsed/sidebar:sr-only. |

### AppShellMain

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The main landmark and the only region that scrolls. The skip link lands here. |

### AppShellFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The row along the bottom. A slot: a status bar, a save bar. |

### AppShellSidebarTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Sidebar"` | Accessible name and tooltip. The expanded state says whether the sidebar is showing. |
| `children` | `ReactNode` |  | Optional visible text after the icon; it then names the button. |

### useAppShell

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `returns` | `{ open, expanded, collapsed, overlay, setOpen, toggle }` |  | For a trigger, a menu item or a nav that adds tooltips while collapsed. open is true for a rail; expanded only at full width. |

## Behavior

- The shell measures itself, not the viewport: under overlayBelow the sidebar stops pushing and becomes a modal sheet with a backdrop, so it behaves the same in a narrow pane as on a phone.
- Docked and sheet are two states. The sheet always starts closed and closing it never changes the docked choice, so a preference saved on a laptop is not overwritten by a visit from a phone.
- With collapsible set to icon the docked sidebar folds to a rail instead of leaving. Its content is still laid out at full width and clipped, so nothing rewraps on the way; children read data-collapsed to drop labels to screen-reader-only text and add a title. Under overlayBelow the rail is gone and the sheet opens at full width.
- Following a link inside the sheet closes it; in the docked sidebar the same link leaves it alone.
- Before the first measure a shell under 640px already renders without a docked column, so a phone never paints a desktop layout for a frame. The sidebar's content keeps its full width while the edge moves, so labels never rewrap.
- Only the page region scrolls. The header, sidebar and footer hold still, and long sidebars scroll on their own.

## Motion

- Docked, the column opens over 200ms on the expo ease-out and closes in 150ms, pushing the page rather than covering it. As a sheet it slides in over 300ms on the drawer curve and leaves in 200ms while the backdrop fades.
- The trigger's icon is a picture of the shell: its pane fills in 150ms as the sidebar opens, and the button dips to 0.94 on press.
- Toggling with the shortcut lands on the same frame. Reduced motion removes the column, slide and backdrop transitions and keeps only the state change.

## Accessibility

- The first tab stop is a skip link that moves focus to the main landmark. The sidebar is a labelled complementary landmark; a hidden sidebar is inert.
- As a sheet it becomes a modal dialog: focus moves in, Tab is held inside, the rest of the shell is inert, and Escape or the backdrop closes it and returns focus to the trigger.
- A rail stays in the tab order and is never inert. Its labels should be hidden with sr-only, not display none, so every icon keeps its name; the trigger's aria-expanded reports full width against rail.
- The trigger is a button with aria-expanded, aria-controls and aria-keyshortcuts. The shortcut is ignored inside editable text, where the same chord belongs to the editor.
