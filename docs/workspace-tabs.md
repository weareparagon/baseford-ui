# Workspace Tabs

Document tabs that close, reorder and overflow, with a dirty dot that becomes the close button.

```bash
npx shadcn@latest add weareparagon/baseford-ui/workspace-tabs
```

Source: [components/ui/workspace-tabs.tsx](../components/ui/workspace-tabs.tsx)

## Usage

```tsx
import { WorkspaceTabs, WorkspaceTabList, WorkspaceTab, WorkspaceTabPanel } from "@/components/ui/workspace-tabs";

<WorkspaceTabs
  value={active}
  onValueChange={setActive}
  order={open.map((r) => r.id)}
  onOrderChange={reorder}
  onTabClose={(id) => close(id)}
  onNewTab={openBlank}
>
  <WorkspaceTabList aria-label="Open records">
    {open.map((r) => (
      <WorkspaceTab key={r.id} value={r.id} dirty={r.unsaved}>
        {r.title}
      </WorkspaceTab>
    ))}
  </WorkspaceTabList>
  {open.map((r) => (
    <WorkspaceTabPanel key={r.id} value={r.id} keepMounted>
      <RecordForm record={r} />
    </WorkspaceTabPanel>
  ))}
</WorkspaceTabs>
```

## Props

### WorkspaceTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The open tab. Controlled. |
| `defaultValue` | `string \| null` | `null` | The open tab when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when a tab is opened, and with the neighbor (or null) when the open tab closes. |
| `order` | `string[]` |  | Tab values in order. Controlled. |
| `defaultOrder` | `string[]` |  | Starting order when uncontrolled. Defaults to the order of the children. |
| `onOrderChange` | `(order: string[]) => void` |  | Called as a tab is dragged past a neighbor or moved with Alt and an arrow. |
| `onTabClose` | `(value: string) => void \| false` |  | A tab asked to close. Remove it from your list; return false to keep it open. |
| `onNewTab` | `() => void` |  | Shows the + button and is called when it is pressed. |

### WorkspaceTabList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` |  | Names the tab list. |
| `activateOnFocus` | `boolean` | `true` | Arrow keys open the tab they land on. Turn off when panels are expensive to show. |
| `showMenu` | `boolean` | `true` | The menu at the end that lists every open tab. |
| `menuLabel` | `string` | `"All open tabs"` | Accessible name of the menu button. |
| `newTabLabel` | `string` | `"New tab"` | Accessible name of the + button. |

### WorkspaceTab

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique among the open tabs. Must be a direct child of WorkspaceTabList. |
| `children` | `ReactNode` |  | The title. Truncates past 200px; the full text is the tooltip. |
| `textValue` | `string` |  | Plain-text title for announcements and the menu when children is not a string. |
| `icon` | `ReactNode` |  | 14px icon before the title. |
| `dirty` | `boolean` | `false` | Unsaved changes: a dot sits in the close button's place until the tab is hovered or focused. |
| `closable` | `boolean` | `true` | Set false for a tab that must stay open. |
| `disabled` | `boolean` | `false` | Cannot be opened or focused. |

### WorkspaceTabPanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The tab this panel belongs to. |
| `keepMounted` | `boolean` | `false` | Keep the panel in the DOM while hidden, so a half-filled form survives a tab switch. |

## Behavior

- Closing the open tab opens the one that slides into its place (the right neighbor, else the left) and moves focus there; closing the last tab puts focus on the + button.
- onTabClose can return false to refuse, for an unsaved record that needs a confirmation first. Nothing changes until you remove the tab yourself.
- When the tabs outgrow the strip it scrolls sideways with a fade on each hidden edge, the open tab is always scrolled clear of the fades, and the menu at the end lists every tab with its unsaved mark.
- A clean open tab keeps its × visible; a dirty one shows the dot until it is pointed at. On touch the open tab always shows the ×.
- Middle click closes. Dragging a tab also opens it, as in an editor.

## Motion

- A closing tab collapses its width to zero in 140ms and a new one grows in over 180ms, so neighbors slide rather than jump.
- The signal line on the open tab is one shared element that glides between tabs on the snappy spring (stiffness 700, damping 60); arrow-key switches move it instantly.
- The dirty dot and the × swap inside one 20px box with a 100ms scale and fade. Dragged tabs trade places on the soft spring.
- Reduced motion: tabs appear and vanish without the width change, the line jumps, and the strip scrolls without smoothing.

## Accessibility

- A tablist with tabs and tabpanels. Arrow keys move between tabs, Home and End jump to the ends, Delete closes the focused tab, Alt with left or right moves it.
- The × is a pointer affordance kept out of the tab order and the accessibility tree; each closable tab carries aria-keyshortcuts and a description that says Delete closes it.
- A dirty tab reads "unsaved changes" after its title. Closing and moving are announced in a polite live region.
