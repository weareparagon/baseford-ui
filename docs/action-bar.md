# Action Bar

Floating bulk-action toolbar that rises on selection and overflows what won't fit.

```bash
npx shadcn@latest add weareparagon/baseford-ui/action-bar
```

Source: [components/ui/action-bar.tsx](../components/ui/action-bar.tsx)

## Usage

```tsx
import { ActionBar, ActionBarCount, ActionBarAction, ActionBarSeparator, ActionBarClose } from "@/components/ui/action-bar";

<ActionBar open={selected.length > 0} onDismiss={() => setSelected([])} aria-label="Actions for selected orders">
  <ActionBarCount count={selected.length} noun={{ one: "order", other: "orders" }} />
  <ActionBarSeparator />
  <ActionBarAction icon={<User />} onAction={() => assign(selected)}>Assign</ActionBarAction>
  <ActionBarAction icon={<Calendar />} onAction={() => reschedule(selected)}>Reschedule</ActionBarAction>
  <ActionBarAction icon={<Download />} onAction={() => exportRows(selected)}>Export</ActionBarAction>
  <ActionBarSeparator />
  <ActionBarAction variant="danger" icon={<Trash />} onAction={() => voidOrders(selected)}>Void</ActionBarAction>
  <ActionBarClose>Clear</ActionBarClose>
</ActionBar>
```

## Props

### ActionBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  | Whether the bar shows. Usually selected.length > 0. |
| `onDismiss` | `() => void` |  | Called by ActionBarClose and by Escape. Clear the selection here. |
| `position` | `"fixed" \| "absolute"` | `"fixed"` | Fixed to the viewport, or absolute at the bottom of the nearest positioned ancestor. |
| `dismissOnEscape` | `boolean` | `true` | Escape dismisses unless a menu, dialog or text field has the key. |
| `moreLabel` | `string` | `"More actions"` | Accessible name of the overflow button. |
| `aria-label` | `string` |  | Names the toolbar. Say what the actions apply to. |

### ActionBarCount

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` (required) | `number` |  | How many are selected. |
| `noun` | `{ one: string; other: string }` |  | What is selected: "order" / "orders". |
| `allLabel` | `string` |  | Replaces the number when everything matching is selected: "All 1,284". |

### ActionBarAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onAction` | `() => void \| Promise<unknown>` |  | Runs the action. A promise holds a spinner at the same width until it settles. |
| `icon` | `ReactNode` |  | A 14px icon before the label. |
| `variant` | `"default" \| "danger"` | `"default"` | Danger actions keep their place and color and never move into More. |
| `label` | `string` |  | Its name in the More menu when the children aren't plain text. |
| `disabled` | `boolean` | `false` | Dims the action; it stays focusable so the reason can be found. |

### ActionBarSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A 16px hairline. Put one before a danger action to keep it apart. |

### ActionBarClose

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | A text label such as "Clear", shown with an Esc hint. Without children it is a cross. |
| `label` | `string` | `"Clear selection"` | Accessible name for the cross. |

## Behavior

- The bar is as wide as its content up to its container. When that is not enough, trailing ordinary actions move into a More menu, in order, and come back as room returns.
- Danger actions, the count and Clear never overflow; in a very tight bar a danger action gives up its label before its place.
- An action started from More keeps running on the same instance, so its pending state is shown on the More button and it cannot be started twice.
- Escape dismisses from anywhere on the page, but not while a menu, dialog or text field would use the key.
- A bar that is already open on first render is simply there, with no entrance.

## Motion

- Rises 16px from the bottom edge with scale 0.97 on the snappy spring; leaves in 120ms on an ease-in, moving 10px.
- The count rolls 9px in 180ms, upward when the selection grows and downward when it shrinks; the words beside it hold still.
- Reduced motion keeps a 150ms fade for the bar and a crossfade for the count.

## Accessibility

- role=toolbar with one tab stop; arrow keys move between actions, Home and End jump to the ends, and hidden actions leave that order.
- The count is announced through a polite live region as it changes; Clear exposes Escape through aria-keyshortcuts.
- The bar does not take focus when it appears. Place it after the table in the DOM so Tab reaches it next.
