# SLA Timer

A deadline clock that goes on track, at risk, breached, with holds that stop it.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sla-timer
```

Source: [components/ui/sla-timer.tsx](../components/ui/sla-timer.tsx)

## Usage

```tsx
import { SlaTimer } from "@/components/ui/sla-timer";

<SlaTimer
  label="Response due"
  startedAt={ticket.openedAt}
  target={4 * 3600}
  holds={[{ from: hold.startedAt, to: hold.endedAt, reason: "Awaiting parts" }]}
/>

// Business hours: compute what is left yourself.
<SlaTimer label="Permit decision" startedAt={filedAt} target={30 * 86400} remaining={workingSecondsLeft} />
```

## Props

### SlaTimer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `startedAt` (required) | `Date \| number \| string` |  | When the clock started. |
| `target` (required) | `number` |  | Seconds allowed. |
| `holds` | `{ from; to?; reason? }[]` |  | Stretches that do not count. A hold with no end stops the clock and shows its reason. |
| `stoppedAt` | `Date \| number \| string \| null` |  | When the work was done. Freezes the clock as met or breached. |
| `remaining` | `number` |  | Seconds left, computed by you (business hours, calendars). Replaces the built-in arithmetic; negative is overdue. |
| `atRisk` | `number` | `target × 0.2` | Seconds left at which it turns at risk. Marked on the track. |
| `label` | `string` |  | What is being timed. Also the timer's accessible name. |
| `mode` | `"remaining" \| "elapsed"` | `"remaining"` | Count down what is left, or up what has been used. |
| `format` | `"clock" \| "compact" \| "auto"` | `"auto"` | HH:MM:SS, 2d 04h, or clock under a day and compact above. |
| `labels` | `Partial<Record<SlaState, string>>` |  | Replace the state words. |
| `size` | `"sm" \| "md"` | `"md"` | 15px or 20px digits. |
| `hideTrack` | `boolean` | `false` | Drop the progress track for table cells. |
| `onStateChange` | `(state: SlaState) => void` |  | Called when the state steps. |

### useSla

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `{ startedAt, target, holds, stoppedAt, remaining, atRisk }` | `{ state, remaining, elapsed, fraction, hold, riskFraction }` |  | The arithmetic and the state without the clock, for rows that draw their own. |

## Behavior

- Held time is subtracted, so the deadline moves out by exactly as long as the holds lasted. While a hold is open the digits stop and the caption gives the reason.
- Past zero the readout counts the overrun up with a plus sign and the word overdue, so the worst case is never a row of zeros.
- With a remaining override the component does no clock arithmetic of its own and no timer runs; re-render it as often as your calendar changes.
- Renders dashes of the same width on the server and until the client has a clock. Stopped and overridden clocks render fully on the server.
- The plus sign takes one character when the clock goes overdue; the caption after it shifts once, at the moment everything else changes too.

## Motion

- Only a digit that changed moves: it drops in over 45% of its height in 110ms. The track glides linearly between one-second steps.
- Each step to at risk, breached or met washes the block once in that tone's soft color, 1100ms, and never repeats.
- Reduced motion: digits change in place, the track steps, and the wash shortens to 600ms.

## Accessibility

- The readout is role=timer with the label as its name and a spoken value to the minute; timers are not live, so seconds are never announced.
- A separate polite status region speaks once per state change: Response due: At risk, 14 minutes left.
- State is a shape and a word as well as a tone: circle, triangle, barred octagon, pause bars, tick.
