# Task Steps

Stages of a long job with live timers, drawn checks and a filling rail.

```bash
npx shadcn@latest add weareparagon/baseford-ui/task-steps
```

Source: [components/ui/task-steps.tsx](../components/ui/task-steps.tsx)

## Usage

```tsx
import { TaskStep, TaskSteps } from "@/components/ui/task-steps";

<TaskSteps aria-label="Upload ADCS firmware to OL-07">
  <TaskStep status="done" label="Checking the link" description="Link margin 6.2 dB" startedAt={t0} endedAt={t1} />
  <TaskStep status="active" label="Uploading image" description="Frame 4,096 of 4,301" startedAt={t1} />
  <TaskStep status="pending" label="Verifying checksum" />
</TaskSteps>

// When a step fails, say why and offer the way forward.
<TaskStep
  status="failed"
  label="Running self-test"
  startedAt={t2}
  endedAt={t3}
  error="2 of 214 checks failed: reaction wheel 3 speed out of range."
  action={<Button onClick={retry}>Retry self-test</Button>}
/>
```

## Props

### TaskSteps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` |  | Names the job, e.g. “Upload program to VMC-05”. Renders an ordered list; every other prop goes to the ol. |

### TaskStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"pending" \| "active" \| "done" \| "failed" \| "skipped"` |  | Drives the marker, the colors, the rail below it and what is announced. |
| `label` (required) | `ReactNode` |  | The stage name. Truncates on one line; the timer never does. |
| `description` | `ReactNode` |  | One line of detail. Change it while active and each new line crossfades in without moving anything. |
| `startedAt` | `number \| Date` |  | When the step began. With no endedAt, the timer ticks once a second. |
| `endedAt` | `number \| Date` |  | When it finished or failed. Freezes the timer. |
| `error` | `ReactNode` |  | What went wrong. Shown under the label when failed. |
| `action` | `ReactNode` |  | Controls under the error, such as Retry and View logs. |

### useElapsed

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `startedAt` | `number \| Date` |  | Returns elapsed milliseconds, live while there is no end. Null on the server. |
| `endedAt` | `number \| Date` |  | Stops the clock. formatDuration(ms) prints 42s, 3m 07s or 1h 12m. |

## Behavior

- Every running timer on the page shares one clock that ticks on the second boundary and sleeps while the tab is hidden; elapsed time is derived from timestamps, so nothing drifts.
- Timers render nothing on the server and fill in after hydration, so no time is baked into the HTML.
- The error and actions grow open under a failed step instead of shoving the steps below it down in one frame.
- When a Retry inside the failed step removes itself, focus moves to the step rather than falling to the top of the page.

## Motion

- Markers swap on the pop spring from 0.6 scale; the check and the cross draw their strokes in 320ms on the expo ease-out.
- The rail under a finished step fills from the top in 500ms on the in-out quart, carrying the eye to the next stage.
- Timer digits roll rather than flicker, and description lines slide 5px with a 2px blur as they swap.
- Reduced motion keeps 150ms crossfades, shows a still arc instead of a spinning one, and drops the scale, draw and roll.

## Accessibility

- An ordered list; the active step carries aria-current="step".
- Each step has a polite live region that says its label and state when the state changes (“Building, done after 42s”). The ticking timer sits outside it, so it is never read every second.
- Markers, the rail and the timer are decorative; the same information is in the spoken text.
