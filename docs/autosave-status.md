# Autosave Status

Saving, saved, offline and failed states in one pill that springs to fit.

```bash
npx shadcn@latest add weareparagon/baseford-ui/autosave-status
```

Source: [components/ui/autosave-status.tsx](../components/ui/autosave-status.tsx)

## Usage

```tsx
import { AutosaveStatus, useOnline } from "@/components/ui/autosave-status";

const online = useOnline();

<AutosaveStatus
  status={!online ? "offline" : saving ? "saving" : failed ? "error" : "saved"}
  savedAt={lastSavedAt}
  pending={queue.length}
  onRetry={flush}
/>
```

## Props

### AutosaveStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"idle" \| "saving" \| "saved" \| "offline" \| "error"` |  | What the document is doing. idle collapses the pill to nothing. |
| `savedAt` | `Date \| number \| null` |  | When the last save landed. Shows “just now”, “3m ago”, then a date; refreshed every 30s, with the exact time on hover. |
| `pending` | `number` |  | Edits queued while offline: “Offline · 3 changes waiting”. |
| `onRetry` | `() => void` |  | Adds a Retry button after “Couldn’t save”. |
| `minSaving` | `number` | `600` | The spinner holds at least this many ms, so quick saves don’t flicker. |
| `locale` | `string` |  | For the relative and absolute times. Defaults to the browser’s. |

### useOnline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `returns` | `boolean` |  | The browser’s online state, updated on online/offline events. true during server render. |

## Behavior

- A save that finishes instantly still reads “Saving…” for 600ms before the tick, so the status never strobes while typing.
- Offline keeps the reassurance specific: how many edits are waiting, not a generic warning.
- The relative time is computed after mount and ticks every 30s, so server and client never disagree about “now”.
- Retry sits outside the clipped pill, so its focus ring and 44px touch area are never cut.

## Motion

- The pill’s width springs (snappy: 520 stiffness, 38 damping) to each state’s measured width, so the header beside it glides instead of jumping.
- Labels slide 6px through with a 2px blur (240ms in, 140ms out); the tick draws in 320ms and the offline dot breathes on a slow 2.4s ping.
- Reduced motion keeps 150ms fades, a still spinner and an instant width.

## Accessibility

- Saved, offline and failure states are announced through a polite live region; Saving… is not, to keep typing quiet.
- The time is a real <time> with an ISO datetime and the full date and time as its title.
- State is carried by words as well as color and icon.
