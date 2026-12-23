# Notification Inbox

A bell that rings on arrival and opens a grouped, keyboard-driven inbox with undo.

```bash
npx shadcn@latest add weareparagon/baseford-ui/notification-inbox
```

Source: [components/ui/notification-inbox.tsx](../components/ui/notification-inbox.tsx)

## Usage

```tsx
import { NotificationInbox } from "@/components/ui/notification-inbox";

<NotificationInbox
  items={notifications}
  onItemsChange={setNotifications}
  onOpenItem={(n) => router.push(n.href)}
  onArchive={(n) => api.archive(n.id)}
/>
```

## Props

### NotificationInbox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `InboxNotification[]` |  | Controlled list. Each has id, title, time, and optionally preview, actor, icon, read and mention. |
| `defaultItems` | `InboxNotification[]` | `[]` | Uncontrolled starting list. |
| `onItemsChange` | `(items: InboxNotification[]) => void` |  | Called when items are read, archived or restored. |
| `onOpenItem` | `(item: InboxNotification) => void` |  | A row was opened. It is marked read first. |
| `onArchive` | `(item: InboxNotification) => void` |  | An archive is final: its 5s undo window passed, the panel closed, or another archive replaced it. |
| `open` | `boolean` |  | Controlled open state, with onOpenChange and defaultOpen. |
| `loading` | `boolean` | `false` | Three skeleton rows shaped like notifications, for the first load. |
| `label` | `string` | `"Notifications"` | The bell's name and the panel's title. |
| `footer` | `React.ReactNode` |  | Bottom right of the panel, e.g. a Settings link. |

## Behavior

- Rows group into Today and Earlier with sticky headers, newest first. Times read now, 4m, 3h, 1d, Mon, then 12 Sep, with the full date on hover, and refresh every minute.
- Archive is instant with a 5s Undo in the footer instead of a confirm. Undo puts the row back where it was; closing the panel makes it final.
- Mark all read disables itself at zero. The unread dot sits in its own gutter, so reading a row changes the dot and text color and nothing moves.
- New notifications that arrive while it's open slide in at the top and the rest move down. Empty tabs say what will land there instead of showing a blank panel.

## Motion

- The bell swings 14° → −11° → 7° → −4° over 600ms, from its top, only when unread rises. The badge rolls and pops with it.
- The panel grows from the bell (scale 0.96, −4px, 200ms expo ease-out) and closes in 120ms. The tab underline slides 200ms on the in-out quart.
- Mark all read fades the dots out top to bottom, 25ms apart and capped at eight. Archived rows slide 24px right in 180ms while the rest spring up on the soft spring. Reduced motion keeps only short fades.

## Accessibility

- The bell is named by text plus the badge's label, so it reads "Notifications 3 unread", and the count changes are announced politely.
- The panel is a Base UI popover: focus starts on the active tab, Escape closes and returns focus to the bell. Arrow keys move between tabs and Enter selects one.
- The list is one tab stop. Arrow keys or j/k move between rows, Home and End jump, Enter opens, E or Delete archives and lands focus on the next row. Unread rows add "unread" to their name.
- Archive buttons are always visible on touch; on desktop they replace the time on hover and focus. The keyboard hints hide on touch.
