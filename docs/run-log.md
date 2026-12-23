# Run Log

A streaming log grouped by step that follows output until you scroll away.

```bash
npx shadcn@latest add weareparagon/baseford-ui/run-log
```

Source: [components/ui/run-log.tsx](../components/ui/run-log.tsx)

## Usage

```tsx
import { RunLog } from "@/components/ui/run-log";

<RunLog
  title="Prepare OL-07 recovery pass"
  streaming={run.status === "running"}
  steps={[
    {
      id: "telemetry",
      label: "Fetch OL-07 housekeeping telemetry",
      status: "done",
      duration: 8200,
      lines: [{ id: "t1", time: 1727000000000, level: "info", text: "query hk OL-07 from 21:00Z to 21:58Z" }],
    },
    { id: "commands", label: "Build the command plan", status: "running", lines: commandLines },
  ]}
/>
```

## Props

### RunLog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` (required) | `LogStep[]` |  | The whole log, grouped by step. Append lines with stable ids; only new rows render. |
| `title` (required) | `ReactNode` |  | Heads the log and names it for screen readers. |
| `streaming` | `boolean` | `false` | Output still arriving: shows Live and a caret on the newest line. |
| `origin` | `number \| Date` |  | Where +00:00.000 is. Defaults to the earliest line. |
| `height` | `number` | `320` | Height of the scrolling area in pixels. |
| `hideHeader` | `boolean` | `false` | Drop the title bar with its live marker, line count and copy button. |

### LogStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable id for the step. |
| `label` (required) | `ReactNode` |  | The step, as the runner names it. |
| `status` (required) | `"pending" \| "running" \| "done" \| "failed" \| "skipped"` |  | Running and failed steps open; finished steps fold, unless the reader toggled them. |
| `lines` (required) | `{ id: string; time: number \| Date; level?: LogLevel; text: string }[]` |  | Output lines. level is debug, info (default), warn or error. |
| `duration` | `number` |  | Milliseconds, shown in the step header once it has finished. |

### runLogText / formatLogTime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(steps, origin?) / (ms)` | `string` |  | The plain-text log the copy button uses, and the +MM:SS.mmm formatter. |

## Behavior

- Follows new output only while the reader is within 24px of the bottom. Scrolling up stops it, and a pill counts what has arrived since (“12 new lines”); pressing it jumps back and resumes.
- Steps open while running or failed and fold once done; the last step stays open when the run ends. Toggling a step by hand overrides that from then on.
- Warnings and errors are counted in each step header, so a folded step still says it had trouble. Error rows carry a red wash, warnings an amber one.
- Lines wrap with a hanging indent under the text column; under 24rem the timestamps and warning counts step aside. Off-screen rows use content-visibility, so long logs stay cheap.
- Timestamps are relative to the run and computed without locale or clock, so server and client render the same text.

## Motion

- New lines fade in over 150ms from their starting style, CSS only; nothing moves, because a log that jiggles can't be read.
- Step headers stick to the top while their lines scroll. Steps fold on a 200ms quart height ease; the status glyph pops on the pop spring and the tick draws in 300ms.
- The jump pill rises 8px on the snappy spring; the jump itself scrolls smoothly and is instant under reduced motion. Counts roll.
- Reduced motion drops the travel, springs and path drawing and keeps short fades.

## Accessibility

- The scroller is a focusable role="log" region with aria-live off, so arrow keys, Page Down and End scroll it without every line being read aloud.
- A separate polite status announces step changes (“Run migrations: done”), not individual lines.
- Step headers are disclosure buttons with the status in words; levels are written (ERR, WRN), never color alone.
