# Approval Chain

A sign-off route with parallel steps, decisions that commit optimistically and a one-line form.

```bash
npx shadcn@latest add weareparagon/baseford-ui/approval-chain
```

Source: [components/ui/approval-chain.tsx](../components/ui/approval-chain.tsx)

## Usage

```tsx
import { ApprovalChain, type ApprovalStage } from "@/components/ui/approval-chain";

const stages: ApprovalStage[] = [
  { id: "design", label: "Design engineering", approver: "P. Marchetti", state: "approved", decidedAt: "2026-11-21T16:20:00Z" },
  [
    { id: "stress", label: "Stress analysis", approver: "A. Bergström", state: "approved" },
    { id: "mfg", label: "Manufacturing", group: { name: "Cell 4 engineers", required: 1, of: 3 }, state: "approved" },
  ],
  { id: "quality", label: "Quality", approver: "T. Nakamura", state: "current", canDecide: true },
  { id: "ccb", label: "Configuration control board", state: "pending" },
];

<ApprovalChain
  stages={stages}
  viewer="T. Nakamura"
  onDecide={(step, decision, comment) => api.decide(step.id, decision, comment)}
/>

// In a table cell: "2 of 4 · waiting on Quality"
<ApprovalChain variant="compact" stages={stages} />
```

## Props

### ApprovalChain

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `stages` (required) | `(ApprovalStepData \| ApprovalStepData[])[]` |  | The route in order. An array is a set of parallel steps that must all finish. |
| `onDecide` | `(step, decision, comment) => void \| Promise<void>` |  | Record the decision. If the promise rejects, the step goes back to waiting with the comment still in the field. |
| `viewer` | `string` |  | Shown as “by …” on a decision made here until the server's version arrives. |
| `variant` | `"full" \| "compact"` | `"full"` | The whole route, or one line for a table cell. |
| `label` | `string` | `"Approval chain"` | Names the list for assistive tech. |
| `formatTime` | `(date: Date) => string` |  | Formats decision times. Defaults to day, month and Zulu time, which is identical on server and client. |
| `requireComment` | `ApprovalDecision[]` | `["returned", "rejected"]` | Decisions that won't send without a comment. |

### ApprovalStepData

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable id. |
| `label` (required) | `string` |  | The function signing off. Used in “waiting on …”. |
| `approver` | `string` |  | A named approver. |
| `group` | `{ name: string; required: number; of: number }` |  | A role or group, read as “Any 1 of 3 · name”. |
| `state` (required) | `"pending" \| "current" \| "approved" \| "returned" \| "rejected" \| "skipped" \| "delegated"` |  | Each state has its own shape on the rail and its own word. |
| `decidedAt` | `Date \| string \| number` |  | When it was decided. |
| `decidedBy` | `string` |  | Who decided, when it isn't the named approver. |
| `delegatedTo` | `string` |  | With state delegated: who it waits on now. |
| `comment` | `string` |  | Shown as a quote under the step. |
| `canDecide` | `boolean` |  | The viewer may decide this step. Only read while it is current. |

### ApprovalStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `step` (required) | `ApprovalStepData` |  | The step to draw, for building your own layout. |
| `marker` | `boolean` | `false` | Draw the state glyph beside the label and lead the status line with the state word. |
| `saving` | `boolean` | `false` | Adds “recording” after the time. |
| `actions` | `ReactNode` |  | Rendered under the step, usually ApprovalActions. |

### ApprovalActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onDecide` (required) | `(decision: ApprovalDecision, comment: string) => void` |  | Called with the decision and the trimmed comment. |
| `requireComment` | `ApprovalDecision[]` | `["returned", "rejected"]` | Decisions that open the comment field first. |
| `defaultDecision` | `ApprovalDecision` |  | Start with the field open on this decision, e.g. after a failed send. |
| `defaultComment` | `string` | `""` | Text to start the field with. |
| `error` | `ReactNode` |  | What went wrong last time. Announced as an alert. |
| `disabled` | `boolean` | `false` | Disables all three buttons. |
| `labels` | `Partial<Record<ApprovalDecision, string>>` |  | Rename Approve, Return and Reject. |

### ApprovalChainSummary

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `stages` (required) | `ApprovalStage[]` |  | Draws a pip per stage and the one-line status. summarizeApproval(stages) returns the same as data. |

### useApprovalChain

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `{ stages, onDecide, viewer }` | `options` |  | The optimistic model alone. Returns { stages, summary, decide, saving, failure, announcement }. |

## Behavior

- A decision shows at once: the step takes its new state, and if that completes its stage the next one becomes current before the server answers.
- If recording fails the step returns to waiting, an alert says nothing changed, and the comment field reopens with the text that was typed.
- An optimistic decision only covers a step the props still call current, so the server's version of the chain always wins when it arrives.
- Return and Reject need a comment. Sending without one marks the field, says what to write and keeps focus in it.
- Parallel steps sit side by side and stack below 20rem of container width; their labels wrap rather than truncate.

## Motion

- When a stage completes, its tick draws in 200ms and the connector below fills downward in 200ms on the expo ease-out. Ticks that were already there on load do not draw.
- The comment field grows from the buttons in 140ms and closes in 120ms.
- Reduced motion: the tick and the fill appear at once and the field fades without changing height over time.

## Accessibility

- An ordered list; the open stage has aria-current="step". Every state is a word as well as a shape, so nothing rests on color.
- Return and Reject are disclosure buttons (aria-expanded) for the comment form. The field takes focus on open, Escape cancels and returns focus to the button, and Cmd or Ctrl+Enter sends.
- The comment field is linked to its error with aria-invalid and aria-describedby. Decisions and rollbacks are announced in a polite live region.
