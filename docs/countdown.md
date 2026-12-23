# Countdown

Rolling-digit countdown that sleeps off screen and lands in an ended state.

```bash
npx shadcn@latest add weareparagon/baseford-ui/countdown
```

Source: [components/ui/countdown.tsx](../components/ui/countdown.tsx)

## Usage

```tsx
import { Countdown } from "@/components/ui/countdown";

<Countdown to="2026-12-03T22:00:00Z" label="Outage starts in" ended="Outage in progress" />

// Inline, warning in the last minute, and a button once it runs out.
<Countdown
  to={heldUntil}
  variant="compact"
  warnBelow={60}
  ended={<button onClick={resend}>Resend code</button>}
/>
```

## Props

### Countdown

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `to` (required) | `Date \| string \| number` |  | When it ends: a Date, a timestamp in ms, or an ISO string. |
| `variant` | `"block" \| "compact"` | `"block"` | Tiles with localized unit labels, or one line of text (2d 04:12:09, 4:12:09, 0:42) that sits in a sentence. |
| `warnBelow` | `number` |  | Seconds left at which the digits turn to the warning color. |
| `ended` | `React.ReactNode` | `"Ended"` | What replaces the digits at zero, such as a message or the next action. |
| `onComplete` | `() => void` |  | Called once when it reaches zero while mounted. Not called when it mounts already past. |
| `label` | `string` |  | Accessible name of the timer, read before the time: “Outage starts in”. |
| `locale` | `string` |  | BCP 47 locale for digits, unit labels and the spoken time. Defaults to the reader's. |

### useCountdown

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `to` (required) | `Date \| string \| number` |  | First argument. Returns { remaining, parts, ended }, with remaining in ms and null on the server. |
| `paused` | `boolean` | `false` | Stops the per-second ticks but still wakes once at the end, so completion is never missed. |

## Behavior

- Time is always computed from the target, never counted down, so it can't drift. Ticks land on the target's own second boundary.
- Off screen or in a hidden tab it stops ticking, but keeps one timer for the finish so onComplete still fires on time. Scrolled back, the digits roll to the right value.
- Days appear only while there are days left; the compact line also drops hours under an hour, so an OTP resend reads 0:42, not 00:00:42.
- The block keeps its height when the tiles give way to the ended content, so nothing below it jumps.
- Hydration safe: the server renders dashes, the client fills in the real time right after hydration.

## Motion

- Each tick rolls only the digits that changed, downward, in 550ms on the expo ease-out (NumberFlow in a group so the columns move together). Tens of minutes and seconds wrap 0 to 5, not 0 to 9.
- At zero the digits leave with a 2px blur and a 0.98 scale in 180ms, and the ended content rises 4px into place in 280ms after a 60ms pause.
- The warning color fades in over 300ms. Reduced motion changes digits in place and crossfades the ended state.

## Accessibility

- role=timer, named by label. The visual digits are hidden from assistive tech and a quieter text says “2 days, 4 hours, 12 minutes”, updated to the minute.
- A polite live region announces a text ended state once, when it happens.
- When the ended content is a button, keep focus sensible after it's used; the demo moves it to the row so it isn't dropped on the page.
