# Connection Status

Offline, reconnecting and back-online in one pill that morphs between them.

```bash
npx shadcn@latest add weareparagon/baseford-ui/connection-status
```

Source: [components/ui/connection-status.tsx](../components/ui/connection-status.tsx)

## Usage

```tsx
import { ConnectionStatus } from "@/components/ui/connection-status";

// Follows the browser's online and offline events on its own.
<ConnectionStatus pending={queue.length} />

// Or drive it from your socket.
<ConnectionStatus status={socket.state} retryAt={socket.nextRetryAt} onRetry={socket.reconnect} />
```

## Props

### ConnectionStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `"online" \| "offline" \| "reconnecting"` |  | Controlled state. Left out, it follows navigator.onLine and the online and offline events. |
| `retryAt` | `number` |  | Epoch ms of the next automatic attempt, shown as a rolling countdown while reconnecting. |
| `onRetry` | `() => void` |  | Adds Retry now while reconnecting. It disables itself until retryAt or status changes. |
| `pending` | `number` | `0` | Changes waiting to sync. Named while offline, counted through once back online. |
| `backOnlineFor` | `number` | `2400` | Milliseconds Back online stays after the last pending change syncs. |
| `position` | `"fixed" \| "absolute"` | `"fixed"` | Pinned to the viewport (above the safe area), or inside a positioned parent. |
| `placement` | `"top" \| "bottom"` | `"bottom"` | The edge it lives on and enters from. |

### useOnlineStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(none)` | `() => boolean` |  | The browser's online flag, live. true on the server so nothing flashes on load. |

## Behavior

- Back online is a moment, not a state: it appears only when a lost connection returns, waits for pending to reach 0 ("Syncing 2 of 3"), then shows "3 changes synced" for 2.4s and leaves.
- Going offline again mid-celebration drops straight back to the offline message; nothing queues behind it.
- When the countdown reaches 0 or Retry now is pressed, it says Trying now… and disables the button until your code reports a new retryAt or status, so one press means one attempt.
- It sizes to its content up to its container's width. In narrow containers the secondary text truncates and the countdown keeps only the seconds.

## Motion

- Enters 16px from its edge with a 4px blur on the snappy spring; leaves toward the same edge in 180ms.
- Between states the width springs to the new content on the soft spring (260/28) while the content swaps in 240ms with an 8px slide and 3px blur, so it reads as one pill changing its mind.
- The tick scales in on the pop spring and draws in 320ms. Seconds roll over 380ms. Reduced motion snaps the width, stops the spinner and keeps 120–150ms fades.

## Accessibility

- A polite status region speaks full sentences ("You’re offline. 3 changes will sync when you reconnect."); the ticking countdown is aria-hidden so it isn't read every second.
- It never takes focus. Retry now is a native button with a 44px target on touch.
- Meaning never rests on color: each state has its own icon and words.
