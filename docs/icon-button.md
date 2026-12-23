# Icon Button

Square button with a required label, warm tooltips and a sprung squash.

```bash
npx shadcn@latest add weareparagon/baseford-ui/icon-button
```

Source: [components/ui/icon-button.tsx](../components/ui/icon-button.tsx)

## Usage

```tsx
import { IconButton, IconButtonProvider } from "@/components/ui/icon-button";

<IconButtonProvider>
  <IconButton label="Copy link" shortcut="⌘ L" onClick={copyLink}>
    <Link />
  </IconButton>
  <IconButton label="Sync now" loading={syncing} onClick={sync}>
    <Refresh />
  </IconButton>
</IconButtonProvider>
```

## Props

### IconButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What it does, as a verb ("Copy link"). The accessible name, and the tooltip by default. |
| `children` (required) | `ReactNode` |  | The icon. Sized to 14px in sm and 16px otherwise. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px square. Every size takes a 44px tap on touch screens. |
| `variant` | `"ghost" \| "secondary"` | `"ghost"` | No chrome until hover, or a bordered raised surface. |
| `tooltip` | `boolean \| ReactNode` | `true` | true shows the label; text shows something shorter than the label; false hides it. |
| `shortcut` | `string` |  | Keys shown as keycaps in the tooltip, space-separated: "⌘ ⇧ M". |
| `tooltipSide` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Preferred side; flips when there isn't room. |
| `loading` | `boolean` | `false` | Swaps the icon for a spinner, ignores presses and keeps focus. |

### IconButtonProvider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `number` | `500` | Wait before the first tooltip in the group; siblings then open instantly for 400ms after one closes. |

### ActionTooltip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` (required) | `ReactNode` |  | The tooltip text. Wrap any single trigger element in it. |
| `shortcut` | `string` |  | Keycaps after the text. |
| `side` | `TooltipSide` | `"top"` | Preferred side. |
| `children` (required) | `ReactElement` |  | The trigger; it receives the tooltip's props and ref. |

## Behavior

- The label is required by the type, so an unnamed icon button can't be written.
- In a list, give each button a specific label ("Delete q3-forecast.xlsx") and a short tooltip ("Delete"): screen readers get the object, sighted users aren't read the row back.
- Long tooltips wrap at 256px instead of running off the screen, and flip sides near an edge.
- Tooltips never show on touch, so nothing essential lives in one; the 44px hit area extends only on coarse pointers so neighboring buttons in a desktop toolbar don't steal each other's clicks.
- Inside a ButtonGroup it flattens into a segment and only the icon squashes, so the group's border never tears.

## Motion

- Press squashes to 0.92 in 80ms and springs back (stiffness 420, damping 20) with about a third of a pixel of overshoot, so it feels pushed rather than blinked.
- Tooltips grow from 0.96 and 2px toward their trigger in 150ms on the expo ease-out and leave in 100ms; moving between warm siblings or opening from the keyboard is instant.
- The loading swap scales the icon to 0.6 with a 3px blur while the spinner pops in. Reduced motion drops the squash and scale for a 120ms crossfade.

## Accessibility

- A native button named by aria-label; the icon is aria-hidden.
- The tooltip opens on keyboard focus as well as hover, and closes on Escape or press.
- Loading sets aria-busy and aria-disabled but keeps the button focusable.
