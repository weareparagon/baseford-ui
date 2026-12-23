# Notification Matrix

Events by channels, column select-alls that ripple, and chip cards on phones.

```bash
npx shadcn@latest add weareparagon/baseford-ui/notification-matrix
```

Source: [components/ui/notification-matrix.tsx](../components/ui/notification-matrix.tsx)

## Usage

```tsx
import { NotificationMatrix } from "@/components/ui/notification-matrix";

<NotificationMatrix
  groups={[
    {
      id: "alarms",
      label: "Machine alarms",
      events: [
        { id: "stopped", label: "Machine stopped", description: "A machine leaves cycle on an alarm" },
        { id: "security", label: "Security alerts", required: ["email"] },
      ],
    },
  ]}
  defaultValue={{ stopped: ["email", "in-app"] }}
  onValueChange={(value) => save(value)}
/>
```

## Props

### NotificationMatrix

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` (required) | `NotificationGroup[]` |  | Titled groups of events. Each event can list unsupported channels (drawn as a dash) and required ones (locked on, with a reason). |
| `channels` | `NotificationChannel[]` | `Email, Push, In-app` | The columns. A channel can be disabled with a hint, e.g. push blocked in this browser, and keeps its values. |
| `value` | `Record<string, string[]>` |  | Event id to the channel ids it's delivered on. Required channels are always included. |
| `defaultValue` | `Record<string, string[]>` | `{}` | Starting value when uncontrolled. |
| `onValueChange` | `(value: Record<string, string[]>) => void` |  | Called on every cell or column change with the whole matrix. |
| `disabled` | `boolean` | `false` | Shows the current preferences without letting them change. |
| `eventsLabel` | `string` | `"Notify me about"` | The label over the event column on wide layouts. |

## Behavior

- A column select-all goes mixed when some events are on; pressing it turns the whole column on, or off when it's already all on. Locked and unsupported cells are left alone.
- Below 30rem of container width the same DOM restacks: each event becomes a card with a row of channel chips, and the header becomes chips that select all.
- A disabled channel keeps its values and still reports its column state, so allowing push later restores exactly what was chosen.
- The header sticks while the list scrolls; set --matrix-sticky-top to clear a sticky app bar. overflow-clip rounds the corners without breaking the stick.

## Motion

- Ticks draw their path in 240ms on the expo ease-out and erase in 100ms. A column toggle staggers each changed cell by 22ms down the column, capped after eight rows, so the change reads as one sweep.
- Hovering or focusing a column's select-all washes that column at 3% foreground, through group labels, so you see what it will change before you press it.
- Boxes squash to 0.86 on press. Reduced motion drops the stagger, the squash and the path draw for a 120ms fade.

## Accessibility

- Base UI checkboxes. Each event is a labeled group, so a cell reads as “Mentions, Email, checkbox, checked”; select-alls are named “Email for all events” and go mixed.
- Tab visits every checkbox; arrow keys move like a grid, up and down a channel and across an event, skipping locked and blocked cells.
- Locked cells are described by their reason, which sighted users also get in a tooltip. Column toggles announce the result in a polite live region.
