# Console Shell

Three-pane console frame with resizable panes, a dock and F6 to walk its regions.

```bash
npx shadcn@latest add weareparagon/baseford-ui/console-shell
```

Source: [components/ui/console-shell.tsx](../components/ui/console-shell.tsx)

## Usage

```tsx
import {
  ConsoleShell, ConsoleShellBar, ConsoleShellRail, ConsoleShellMain,
  ConsoleShellPane, ConsoleShellPaneHeader, ConsoleShellPaneTrigger,
  ConsoleShellDock, ConsoleShellDockHeader, ConsoleShellDockBody, ConsoleShellStatus,
} from "@/components/ui/console-shell";

// The shell fills its parent: give that the viewport's height.
<div className="h-dvh">
  <ConsoleShell defaultDockHeight={saved} onDockHeightChange={save}>
    <ConsoleShellBar>
      <TopBar>
        <ConsoleShellPaneTrigger side="start" />
        <ConsoleShellPaneTrigger side="end" />
      </TopBar>
    </ConsoleShellBar>
    <ConsoleShellRail><ToolButtons /></ConsoleShellRail>
    <ConsoleShellPane side="start" aria-label="Zones">
      <ConsoleShellPaneHeader>Zones</ConsoleShellPaneHeader>
      <ZoneList />
    </ConsoleShellPane>
    <ConsoleShellMain aria-label="Stations"><StationTable /></ConsoleShellMain>
    <ConsoleShellPane side="end" aria-label="Station details">
      <ConsoleShellPaneHeader>{station.name}</ConsoleShellPaneHeader>
      <StationDetails />
    </ConsoleShellPane>
    <ConsoleShellDock aria-label="Events">
      <ConsoleShellDockHeader><h3>Events</h3></ConsoleShellDockHeader>
      <ConsoleShellDockBody><EventLog /></ConsoleShellDockBody>
    </ConsoleShellDock>
    <ConsoleShellStatus><StatusBar /></ConsoleShellStatus>
  </ConsoleShell>
</div>
```

## Props

### ConsoleShell

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `dockOpen` | `boolean` |  | Whether the dock's body is showing. Controlled. |
| `defaultDockOpen` | `boolean` | `true` | Open on first render when uncontrolled. |
| `onDockOpenChange` | `(open: boolean) => void` |  | Called by the fold button, the shortcut and a drag that puts the dock away. |
| `dockHeight` | `number` |  | Height of the dock's body in px. Controlled. |
| `defaultDockHeight` | `number` | `168` | Starting height, and what double-click or Enter on the divider returns to. |
| `onDockHeightChange` | `(height: number) => void` |  | Called when a drag is released or a key resizes the dock, not on every pointer move. |
| `minDockHeight` | `number` | `96` | Lower limit. A drag released under half of it folds the dock instead. |
| `maxDockHeight` | `number` | `480` | Upper limit for the dock's body. |
| `minMainHeight` | `number` | `120` | The workspace never gets shorter than this; it lowers the dock's maximum in a short shell. |
| `minMainWidth` | `number` | `240` | The workspace never gets narrower than this while a side pane is being resized. |
| `shortcut` | `string \| false` | `"j"` | Shows and hides the dock with ⌘ or Ctrl held. False listens for nothing. |
| `regionKey` | `string \| false` | `"F6"` | Moves focus to the next region, or the previous one with Shift. False listens for nothing. |

### ConsoleShellBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Header"` | The row across the top. The label names the region and is the tag shown when the region key lands on it. |

### ConsoleShellRail

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Tools"` | A 44px column down the left edge, beside both the workspace and the dock. |

### ConsoleShellMain

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Workspace"` | Names the main landmark. |
| `className` | `string` |  | Applied to the scroller inside the landmark. |

### ConsoleShellPane

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` (required) | `"start" \| "end"` |  | A navigator at the start of the workspace or an inspector at the end. One pane per side. |
| `open` | `boolean` |  | Whether the pane is showing. Controlled. |
| `defaultOpen` | `boolean` | `true` | Open on first render when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called by the header button, a trigger, the shortcut and a drag that puts the pane away. Not called when the pane folds for lack of room. |
| `size` | `number` |  | Width in px. Controlled. |
| `defaultSize` | `number` | `220` | Starting width, and what double-click or Enter on the divider returns to. |
| `onSizeChange` | `(size: number) => void` |  | Called when a drag is released or a key resizes the pane, not on every pointer move. |
| `minSize` | `number` | `160` | Lower limit. A drag released under half of it collapses a collapsible pane. |
| `maxSize` | `number` | `360` | Upper limit. The workspace's minMainWidth lowers it further when the shell is tight. |
| `collapsible` | `boolean` | `true` | Lets the pane be put away. False removes the header button and the shortcut. |
| `foldBelow` | `number` | `560 start, 760 end` | Shell width, in px, under which the pane folds away on its own and keeps its open state for later. |
| `shortcut` | `string \| false` | `"[" start, "]" end` | Shows and hides the pane with ⌘ or Ctrl held. False listens for nothing. |
| `resizeLabel` | `string` | `"Resize pane"` | Accessible name of the divider on the pane's inner edge. |
| `aria-label` | `string` | `"Navigator" / "Inspector"` | Names the region and is the tag shown when the region key lands on it. |

### ConsoleShellPaneHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `collapseLabel` | `string` | `"Collapse pane"` | Accessible name of the collapse button at the end of the row. |
| `children` | `ReactNode` |  | The pane's title. Truncates to one line in the 32px row. |

### ConsoleShellPaneTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` (required) | `"start" \| "end"` |  | Which pane it shows and hides. Disabled while that pane is folded away or absent. |
| `label` | `string` | `"Navigator" / "Inspector"` | Accessible name and tooltip. The expanded state says whether the pane is showing. |

### ConsoleShellDock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Events"` | Names the dock's region. |
| `resizeLabel` | `string` | `"Resize dock"` | Accessible name of the divider on the dock's top edge. |

### ConsoleShellDockHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `toggleLabel` | `string` | `"Dock"` | Accessible name of the fold button at the end of the row. |
| `children` | `ReactNode` |  | Title, counts and filters. The row is 32px and stays when the body is folded. |

### ConsoleShellDockBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Applied to the scroller, which keeps its full height while the edge travels. |

### ConsoleShellStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Status"` | The strip along the bottom. A slot: put your status bar in it. |

### useConsoleShell

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `returns` | `{ dockOpen, setDockOpen, toggleDock, dockHeight }` |  | For a toolbar button or menu item of your own inside the shell. |

## Behavior

- Nothing scrolls as a page: the frame is fixed and the workspace, the panes and the dock each scroll on their own, so the bar, the rail and the status strip are always where the operator left them.
- A folded dock keeps its 32px header, so a count or the newest alarm stays in view. It remembers its height for when it opens again.
- A drag writes the height straight to a CSS variable and commits once on release. The edge follows the hand below the minimum; let go under half of it and the dock folds rather than snapping back.
- Side panes collapse to nothing and remember their width for when they return. Put a ConsoleShellPaneTrigger in the bar as the way back; closing a pane that holds focus moves focus to its trigger, or to the workspace.
- Under foldBelow a pane folds away on its own, the end pane first by default, and comes back with the state it had when the shell is wide again. The fold does not call onOpenChange, so a saved preference survives a narrow window.
- The workspace's minimum always wins: in a short shell the dock's maximum drops so the workspace never falls under minMainHeight.
- The region key and the dock shortcut only answer while focus is inside the console or nowhere, so a dialog or a second console on the page keeps its own keys.

## Motion

- The dock opens over 200ms on the expo ease-out and folds in 150ms; its content keeps its full height while the edge moves, so rows never reflow. The chevron turns over in 150ms.
- A pane's width opens over 200ms and closes in 150ms on the same curve, the edge sliding over content that holds still. Its trigger's icon fills that pane in 150ms.
- The divider is invisible at rest and draws a 2px line in 150ms when hovered, held or focused. During a drag there is no transition at all: the edge is under the hand.
- Region changes and the shortcut land on the same frame, because they come from the keyboard. Reduced motion removes the height and chevron transitions and keeps only the state change.

## Accessibility

- Every part is a labelled region and the workspace is the main landmark. F6 moves focus to the next region and Shift+F6 to the previous; the region draws a frame and a tag with its name, and Tab then goes inside.
- Every divider is a focusable separator with aria-valuenow, min and max in px. The dock's answers to Up and Down, a pane's to Left and Right (mirrored in RTL): 16px a step, 64 with Shift, Home and End for the limits, Enter or double-click to reset.
- ⌘ or Ctrl with [ and ] toggle the start and end panes, with J the dock. A collapsed or folded pane is inert and leaves the region cycle.
- The fold button has aria-expanded, aria-controls and aria-keyshortcuts. A folded body is inert. On touch, the divider and the button grow to 44px targets.
