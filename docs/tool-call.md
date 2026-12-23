# Tool Call

A tool invocation as one quiet row that opens into its JSON, live timer included.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tool-call
```

Source: [components/ui/tool-call.tsx](../components/ui/tool-call.tsx)

## Usage

```tsx
import { ToolCall, ToolCallGroup } from "@/components/ui/tool-call";

<ToolCall
  name="Search"
  target={'"ALM 1041" in cell history'}
  status="done"
  duration={138}
  summary="3 hits"
  input={{ query: "ALM 1041", scope: "incidents" }}
  output={hits}
/>

// While it runs, pass when it started and the timer ticks on its own.
<ToolCall name="Query" target="VMC-04 spindle load, 14:00–14:10Z" status="running" startedAt={call.startedAt} />

// Ten reads are one row until someone asks.
<ToolCallGroup label="Read 3 records" status="done" summary="212ms">
  {reads.map((r) => <ToolCall key={r.id} name="Read" target={r.record} status="done" duration={r.ms} output={r.text} />)}
</ToolCallGroup>
```

## Props

### ToolCall

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | The tool, as a verb or its id. Sweeps with a soft sheen while running. |
| `status` (required) | `"running" \| "done" \| "error" \| "canceled"` |  | Drives the glyph, the timer and the tone of the row. |
| `target` | `ReactNode` |  | What it acted on: a path, a query, a URL. Monospaced and truncated. |
| `icon` | `ReactNode` |  | A 16px glyph for the kind of tool. |
| `input` | `unknown` |  | The arguments. Objects and arrays render as highlighted JSON; strings as they are. |
| `output` | `unknown` |  | The result, shown the same way. While running with no output, the panel says it is waiting. |
| `error` | `ReactNode` |  | What went wrong. Shown in the row (hidden in narrow columns) and in full in the panel. |
| `summary` | `ReactNode` |  | One short result at the end of the row once done: “3 hits”, “200 OK”. |
| `startedAt` | `number \| Date` |  | When the call started. With no endedAt, the timer runs, ticking once a second. |
| `endedAt` | `number \| Date` |  | When it finished. Freezes the timer. |
| `duration` | `number` |  | Milliseconds, when already known. Wins over startedAt and endedAt. |
| `open` | `boolean` |  | Controlled open state of the details. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled initial open state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the details open or close. |

### ToolCallGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | What the calls did together: “Read 6 files”. |
| `status` (required) | `"running" \| "done" \| "error" \| "canceled"` |  | The group's overall status. |
| `summary` | `ReactNode` |  | Shown at the end of the header, such as a total duration. |
| `icon` | `ReactNode` |  | A 16px glyph for the kind of tool. |
| `children` (required) | `ReactNode` |  | ToolCall rows. Inside a group they drop their own frame and sit as rows. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open) => void` |  | Controlled or uncontrolled open state. |

### useToolCallElapsed

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `startedAt / endedAt / duration` | `number \| Date / number \| Date / number` |  | Returns milliseconds run, live while running, null before hydration. Pair with formatToolDuration(ms). |

## Behavior

- A call with no input, output or error renders as a plain row, not a button that opens nothing.
- The running timer only appears after one second, so fast calls never flash “0s”; once done it switches to a precise value (84ms, 1.4s, 2m 03s).
- Every running call on the page shares one clock that ticks on the second boundary and sleeps while the tab is hidden.
- Failed calls keep their output next to the error, because the log of a failed command is the part people need. In columns under 26rem the error text leaves the row so the target keeps its room.
- Payloads scroll inside a 224px box with contained overscroll, and each has its own copy button that copies the exact text.

## Motion

- The status glyph swaps on the pop spring from 0.5 scale with a 3px blur; the tick and cross draw their paths in 300ms on the expo ease-out.
- Details open with the panel height on a 260ms quart ease-out and the content rising 4px, 50ms behind; closing is 200ms. The chevron turns 90° over 240ms.
- The seconds roll rather than flicker, and the tool name carries a slow sheen only while it is running.
- Reduced motion drops the travel, blur, sheen and path drawing and keeps short opacity fades.

## Accessibility

- The row is a disclosure button with aria-expanded; its name reads the tool, the target, the result and the status (Search, the query, 3 hits, done).
- Payload boxes are focusable scroll regions labeled Input and Output, so long JSON can be scrolled with the keyboard.
- Status is always a glyph plus a word, never color alone.
