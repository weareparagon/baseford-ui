# Resizable Panels

Split panes that drag, resist at their limits and spring shut on double-click.

```bash
npx shadcn@latest add weareparagon/baseford-ui/resizable-panels
```

Source: [components/ui/resizable-panels.tsx](../components/ui/resizable-panels.tsx)

## Usage

```tsx
import { Panel, PanelGroup, PanelHandle } from "@/components/ui/resizable-panels";

<PanelGroup direction="horizontal" onLayout={(sizes) => saveLayout(sizes)}>
  <Panel id="sidebar" defaultSize={24} minSize={16} maxSize={40} collapsible collapsed={!sidebarOpen} onCollapsedChange={(c) => setSidebarOpen(!c)}>
    <ProgramList />
  </Panel>
  <PanelHandle aria-label="Resize sidebar" />
  <Panel id="main">
    <PanelGroup direction="vertical">
      <Panel id="editor"><Editor /></Panel>
      <PanelHandle aria-label="Resize verify log" />
      <Panel id="verify" defaultSize={30} collapsible><VerifyLog /></Panel>
    </PanelGroup>
  </Panel>
</PanelGroup>
```

## Props

### PanelGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `"horizontal" \| "vertical"` | `"horizontal"` | Side by side or stacked. Groups nest. |
| `onLayout` | `(sizes: number[]) => void` |  | Every panel's size in percent, whenever a resize settles. Store it (a cookie keeps SSR exact) and pass it back as defaultSize. |

### Panel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | `string` |  | Used for aria-controls on the handle before it. Generated when omitted. |
| `defaultSize` | `number` |  | Starting size in percent. Panels without one share what is left. |
| `minSize` | `number` | `10` | Percent. Dragging past it resists, or collapses a collapsible panel beyond half of it. |
| `maxSize` | `number` | `100` | Percent. Dragging past it resists and springs back on release. |
| `collapsible` | `boolean` | `false` | Can be dragged, double-clicked or Entered shut. |
| `collapsedSize` | `number` | `0` | Percent when collapsed: 0 hides it, a few percent leaves a rail. |
| `collapsed` | `boolean` |  | Controlled collapse. Changing it animates the panel open or shut. |
| `onCollapsedChange` | `(collapsed: boolean) => void` |  | Called however the panel was opened or closed: drag, double-click, key or prop. |

### PanelHandle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Resize panels"` | Name it after what it resizes: “Resize sidebar”. |
| `grip` | `boolean` | `false` | Always show the grip. It always shows on touch screens and on a collapsed edge. |

## Behavior

- Sizes are percentages, so a layout survives window resizes; a collapsible panel's content keeps its minimum width while it closes, so it is clipped and faded rather than squeezed into a column of broken words.
- Past a limit the handle resists instead of stopping dead, and springs back on release; drag a collapsible panel below half its minimum and it snaps shut, drag back and it snaps open.
- Collapsing remembers the size it had; opening again (double-click, Enter, or the collapsed prop) returns it exactly there. A press that moves less than 3px is a click, never a resize.
- While dragging, the cursor turns one-directional at a limit (e-resize at the minimum) and text selection is suspended page-wide.

## Motion

- Dragging follows the pointer 1:1 with no easing. Snapping shut or open during a drag uses the snappy spring (520 / 38); double-click, Enter and the collapsed prop use the soft spring (260 / 28), around 350ms.
- The handle line steps up after a 150ms hover delay so passing over it never flickers, and its grip grows from half height; while dragging the grip brightens and stretches to 110%.
- Content opacity follows the panel's size as it closes. Keyboard resizes are instant, and reduced motion makes every collapse and spring-back instant too.

## Accessibility

- Each handle is a focusable window splitter: role separator with aria-valuenow, min and max in percent, aria-controls pointing at the panel before it.
- Arrow keys move it 2% (Shift for 10%), Home and End jump to the limits, Enter collapses or restores; stepping below the minimum collapses a collapsible panel.
- A collapsed panel's content is inert, so focus can't wander into something you can't see; the hit area is 9px on a mouse and 21px on touch around a 1px line.
