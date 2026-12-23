# Agent Status

A live pill for a background agent that opens into its run and ends on a tick.

```bash
npx shadcn@latest add weareparagon/baseford-ui/agent-status
```

Source: [components/ui/agent-status.tsx](../components/ui/agent-status.tsx)

## Usage

```tsx
import { AgentStatus } from "@/components/ui/agent-status";

<AgentStatus
  status={run.status}
  title="Plan shift 3, unattended"
  step={run.step}
  totalSteps={7}
  currentStep={run.stepLabel}
  startedAt={run.startedAt}
  endedAt={run.endedAt}
  onStop={() => run.stop()}
  actions={<Button onClick={openRun}>View run</Button>}
/>
```

## Props

### AgentStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"running" \| "waiting" \| "done" \| "failed" \| "stopped"` |  | Drives the glyph, the label, the border tone and the segments. |
| `title` (required) | `ReactNode` |  | The task, as a short name. Heads the details and names the pill for screen readers. |
| `step` | `number` |  | 1-based index of the current step. Rolls when it changes. |
| `totalSteps` | `number` |  | How many steps the run has. Drawn as one segment each in the details. |
| `currentStep` | `ReactNode` |  | What is happening now, or the question it is waiting on. |
| `startedAt` | `number \| Date` |  | Start of the run. With no endedAt, elapsed time ticks once a second. |
| `endedAt` | `number \| Date` |  | End of the run. Freezes the time. |
| `onStop` | `() => void` |  | Adds a Stop button to the details while it runs or waits. |
| `actions` | `ReactNode` |  | More controls for the details footer. |
| `children` | `ReactNode` |  | Anything else for the details, under the progress. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open) => void` |  | Controlled or uncontrolled details. |
| `container` | `HTMLElement \| RefObject` |  | Where the details portal to. Defaults to the body. |

### useRunElapsed

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `startedAt, endedAt` | `number \| Date` |  | Milliseconds run, live while running, null before hydration. Pair with formatRunDuration(ms). |

## Behavior

- The pill reads as a sentence: “Running 2m 13s · step 4/7”, “Needs input · step 2/3”, “Done in 4m 02s”, “Stopped at step 5/7”.
- Opening the details puts focus on the panel, not on Stop, so a second Enter can never end a run by accident.
- Every pill on the page shares one clock that ticks on the second boundary and sleeps while the tab is hidden. The start time is formatted only on the client, in the viewer's locale.
- The details show one segment per step: done ones filled, the current one breathing (amber when waiting, red when failed), all green when done.

## Motion

- The pill's width follows its content over 340ms on the in-out quart, so “Running 2m 13s · step 4/7” becoming “Done in 4m 02s” glides instead of jumping.
- The status word slides 6px and swaps with a 2px blur (240ms); the glyph pops on the pop spring and the tick draws in 340ms. Seconds and steps roll.
- Details grow from the pill: scale from 0.96, 4px of travel and a 2px blur that clears over 200ms; closing is a 150ms fade. Escape closes on the same frame.
- Reduced motion drops travel, blur, width animation and path drawing, keeping the fades.

## Accessibility

- A button that opens a popover (aria-expanded, aria-haspopup); its name is the task and the full state (“Move sessions to signed tokens: Running, 2 minutes 13 seconds, step 4 of 7”).
- The details are labeled by the title and described by the status line; Escape closes them and focus returns to the pill.
- A polite status region announces the outcome once the run ends, not every tick.
