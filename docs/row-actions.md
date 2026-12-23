# Row Actions

Quick actions slide in over the row's meta, the rest wait in a menu.

```bash
npx shadcn@latest add weareparagon/baseford-ui/row-actions
```

Source: [components/ui/row-actions.tsx](../components/ui/row-actions.tsx)

## Usage

```tsx
import { RowActions } from "@/components/ui/row-actions";

<RowActions
  label={alert.subject}
  trailing={alert.time}
  actions={[
    { id: "ack", label: "Acknowledge", icon: <ArchiveIcon />, shortcut: "e", inline: true, onSelect: acknowledge },
    { id: "shelve", label: "Shelve until 06:00Z", icon: <ClockIcon />, shortcut: "h", inline: true, onSelect: shelve },
    { id: "escalate", label: "Escalate to on-call", icon: <ArrowIcon />, onSelect: escalate },
    { id: "dismiss", label: "Dismiss as false alarm", icon: <TrashIcon />, tone: "danger", separated: true, onSelect: dismiss },
  ]}
>
  <a href={alert.url} className="after:absolute after:inset-0">{alert.source}</a>
</RowActions>
```

## Props

### RowActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The row's name. Labels its actions group for screen readers: "Actions for Supply air 19.8 °C". |
| `actions` (required) | `RowAction[]` |  | Every action the row offers. Inline ones show on hover and focus; the rest, and on touch all of them, live in the menu. |
| `children` (required) | `ReactNode` |  | The row's content. Give its primary link or button after:absolute after:inset-0 so the whole row is the target. |
| `trailing` | `ReactNode` |  | Meta such as a time or count. Shares one grid cell with the actions and fades aside when they arrive, so the row never reflows. |
| `menuLabel` | `string` | `"More actions"` | Accessible name of the overflow button. |

### RowAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable key. |
| `label` (required) | `string` |  | Verb for the action. The inline button's name and tooltip, and the menu item's text. |
| `onSelect` (required) | `() => void` |  | Runs the action. |
| `icon` | `ReactNode` |  | 16px icon. Required in practice for inline actions. |
| `inline` | `boolean` | `false` | Show as an icon button on hover and focus. |
| `shortcut` | `string` |  | A single key that runs the action while focus is in the row. Shown in tooltips and the menu. |
| `tone` | `"default" \| "danger"` | `"default"` | Danger colors the menu item and the inline hover. |
| `separated` | `boolean` | `false` | Draw a separator above it in the menu. Put destructive actions last, separated. |
| `disabled` | `boolean` | `false` | Shown but not runnable. |

## Behavior

- The trailing meta and the actions share one grid cell, so the description truncates at the same width whether or not the row is hovered; nothing reflows as the actions arrive.
- Actions stay visible while the row has focus or its menu is open, so moving into the menu never makes them vanish underneath you.
- Single-key shortcuts run while focus is anywhere in the row, but never while typing in a field or navigating the open menu.
- On touch screens there is no hover, so inline actions move into the menu (behind a separator) with 40px rows, and the meta stays visible beside the menu button.

## Motion

- Inline buttons slide 8px in from the right and fade, 200ms ease-out-expo, the one nearest the edge first, 20ms apart; they leave together with no stagger.
- The trailing meta drifts 4px left and fades in 150ms as they arrive. The menu grows from the button (scale 0.96, 160ms) and closes in 100ms.
- Keyboard focus reveals everything without the stagger. Reduced motion keeps the fades and drops the travel.

## Accessibility

- Actions sit in a labeled group after the row's primary control, in tab order; hover-only visibility never hides them from the keyboard.
- Inline buttons carry aria-label and aria-keyshortcuts, with a tooltip showing the key. The overflow is a menu with arrow keys, typeahead and Escape returning focus to it.
