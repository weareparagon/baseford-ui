# Toolbar

Buttons, toggles, a select and an input in one tab stop, overflowing into More.

```bash
npx shadcn@latest add weareparagon/baseford-ui/toolbar
```

Source: [components/ui/toolbar.tsx](../components/ui/toolbar.tsx)

## Usage

```tsx
import { Toolbar, ToolbarButton, ToolbarToggle, ToolbarGroup, ToolbarSeparator, ToolbarSelect, ToolbarLink, ToolbarInput } from "@/components/ui/toolbar";

<Toolbar aria-label="Work orders" end={<ToolbarInput aria-label="Find" placeholder="Find" />}>
  <ToolbarButton icon={<Plus />} tooltip="New work order" shortcut="N" onClick={create}>New</ToolbarButton>
  <ToolbarSeparator />
  <ToolbarGroup label="Selected order">
    <ToolbarButton icon={<User />} tooltip="Assign technician" shortcut="A" onClick={assign} />
    <ToolbarButton icon={<Calendar />} tooltip="Reschedule" shortcut="⇧ R" onClick={reschedule} />
  </ToolbarGroup>
  <ToolbarSeparator />
  <ToolbarToggle pressed={mine} onPressedChange={setMine} tooltip="Assigned to me">Mine</ToolbarToggle>
  <ToolbarSelect label="Shift" options={shifts} value={shift} onValueChange={setShift} />
  <ToolbarLink href="/print-queue">Print queue</ToolbarLink>
</Toolbar>
```

## Props

### Toolbar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md"` | `"sm"` | Control height, 28px or 32px. |
| `variant` | `"surface" \| "plain"` | `"surface"` | A bordered bar, or bare controls for a header you already have. |
| `end` | `ReactNode` |  | Pinned to the far end and never overflowed. The place for the one input. |
| `moreLabel` | `string` | `"More"` | Accessible name of the overflow button. |
| `tooltipDelay` | `number` | `500` | Milliseconds before the first tooltip. Neighbors then open at once for 400ms. |
| `onOverflowChange` | `(count: number) => void` |  | Called with the number of controls currently in More. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Arrow-key axis. Overflow is measured horizontally. |

### ToolbarButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` |  | With no children the button is square and named by tooltip or label. |
| `tooltip` | `string` |  | Tooltip text, and the accessible name of an icon-only button. |
| `shortcut` | `string` |  | Keys shown in the tooltip and in More, space separated: "⌘ R". Display only. |
| `label` | `string` |  | Its name in More when the children aren't plain text. |
| `onClick` | `(event) => void` |  | Runs the command. From More it receives the menu row's event. |
| `disabled` | `boolean` | `false` | Stays focusable so the tooltip can still be read. |

### ToolbarToggle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pressed` | `boolean` |  | Controlled state, with onPressedChange. Or defaultPressed. |
| `onPressedChange` | `(pressed: boolean) => void` |  | Called from the bar or from its checkbox row in More. |
| `icon / tooltip / shortcut / label` | `as ToolbarButton` |  | Same as the button. |

### ToolbarSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Accessible name, and the section heading in More. |
| `options` (required) | `{ value: string; label: string }[]` |  | The choices. The trigger is as wide as the longest. |
| `value` | `string` |  | Controlled value, with onValueChange. Or defaultValue (the first option). |

### ToolbarGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | Names the group, and heads it in More. A group overflows as one unit. |

### ToolbarLink

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` (required) | `string` |  | Stays a real anchor in More. |
| `icon` | `ReactNode` |  | A 14px icon before the label. |

### ToolbarInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` |  | A leading icon inside the field. |
| `className` | `string` |  | Set its width here; it does not grow. |

### ToolbarSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A 16px hairline. Hidden when it would end the visible run; becomes a menu separator in More. |

## Behavior

- A ResizeObserver compares the bar's width with the natural width of its children. Trailing units that don't fit are hidden and listed in a More menu, in the same order.
- A group moves as one unit, so related toggles are never split between the bar and the menu.
- Controls stay mounted while hidden: a toggle is a checkbox row with the same state, a select is a radio section, a link is still an anchor. Uncontrolled state survives.
- The end slot never overflows. Arrow keys move the caret inside an input, so use one input and put it there.
- A custom popup trigger rendered into a ToolbarButton cannot be mirrored into More; keep such controls early in the bar.

## Motion

- Tooltips wait 500ms, then neighbors open on the same frame while the bar is warm; they grow 2px from the control in 150ms.
- The More button fades and scales in from 0.9; menus grow from their trigger in 180ms and leave in 120ms. Press scales to 0.97.
- Reduced motion removes scale and travel and keeps the fades.

## Accessibility

- role=toolbar with roving tabindex: one Tab stop, arrow keys between controls, Home and End, looping. Hidden controls leave the order.
- Icon-only controls take their accessible name from tooltip or label; toggles expose aria-pressed and shortcuts aria-keyshortcuts.
- Disabled controls stay focusable. On touch every control has a 44px tall target.
