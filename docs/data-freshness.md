# Data Freshness

Says how old the data is and steps from live to aging to stale to offline.

```bash
npx shadcn@latest add weareparagon/baseford-ui/data-freshness
```

Source: [components/ui/data-freshness.tsx](../components/ui/data-freshness.tsx)

## Usage

```tsx
import { DataFreshness, StaleOverlay, useFreshness } from "@/components/ui/data-freshness";

const { state } = useFreshness(updatedAt, { staleAfter: 120 });

<DataFreshness updatedAt={updatedAt} staleAfter={120} onRefresh={refetch} refreshEvery={30} />

<StaleOverlay state={state}>
  <TelemetryPanel />
</StaleOverlay>
```

## Props

### DataFreshness

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `updatedAt` (required) | `Date \| number \| string \| null` |  | When the data on screen was fetched. null while the first load is out. |
| `agingAfter` | `number` | `30` | Seconds until live becomes aging. |
| `staleAfter` | `number` | `120` | Seconds until the data should not be trusted. |
| `offline` | `boolean` | `false` | The source is unreachable. Wins over age and stops auto refresh. |
| `onRefresh` | `() => unknown \| Promise<unknown>` |  | Shows the refresh button. The icon spins until the returned promise settles; a rejection is reported. |
| `refreshEvery` | `number` |  | Seconds between automatic refreshes, counted from the last update or attempt. Draws the countdown ring. |
| `prefix` | `string` | `"Updated"` | The word before the age. |
| `labels` | `Partial<Record<FreshnessState, string>>` |  | Replace the state words. |
| `compact` | `boolean` | `false` | Shape without the word. The word stays in the accessible text. |
| `size` | `"sm" \| "md"` | `"md"` | 24px or 28px tall. |
| `onStateChange` | `(state: FreshnessState) => void` |  | Called when the state steps. |

### StaleOverlay

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `state` | `FreshnessState` |  | From useFreshness. The overlay shows for stale and offline. |
| `active` | `boolean` |  | Or drive it directly. |
| `label` | `ReactNode` |  | Defaults to Stale data or Source offline. |
| `action` | `ReactNode` |  | A control beside the label, usually a retry button. |

### useFreshness

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(updatedAt, { agingAfter, staleAfter, offline })` | `{ age, state, now }` |  | Age in whole seconds (null before the client has a clock) and the state, on the shared one-second ticker. |

## Behavior

- The server and the first client render show Waiting with no age, then the clock starts: no hydration mismatch, and the age cell is already its final width.
- One second-aligned timer serves every instance. It stops while the tab is hidden and re-reads the clock on return, so a tab left overnight comes back stale, not 14s old.
- A failed refresh says Refresh failed in place of the age for three seconds, then the age returns and a red square stays on the button until a refresh works.
- Auto refresh counts from the last update or attempt, so a dead source is retried once per interval, not in a loop.
- StaleOverlay dims and desaturates its content but leaves it readable and reachable: old data is still data.

## Motion

- The state shape and word swap in place, 160ms on the expo ease-out with a 4px rise; nothing else moves because every word shares one cell.
- The countdown ring steps once a second and glides linearly between steps; the refresh icon turns only while the promise is out.
- Reduced motion: opacity swaps only, the ring steps without gliding, and the busy icon pulses instead of spinning.

## Accessibility

- State is a shape, a tone and a word: circle live, diamond aging, triangle stale, ring offline.
- Screen readers get the age to the minute, not a second counter; a polite status region announces stale, offline and a failed refresh once.
- The refresh button is a native button named Refresh now, with the time to the next automatic refresh, and aria-busy while it runs.
