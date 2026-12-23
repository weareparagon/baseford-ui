# Agent Plan

A live checklist the agent rewrites mid-run, with edits that grow in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/agent-plan
```

Source: [components/ui/agent-plan.tsx](../components/ui/agent-plan.tsx)

## Usage

```tsx
import { AgentPlan } from "@/components/ui/agent-plan";

<AgentPlan
  title="100-hour inspection, tail 4-0118"
  steps={[
    { id: "read", label: "Read the 4-0118 maintenance history", status: "done" },
    {
      id: "parts",
      label: "Source parts for open discrepancies",
      status: "active",
      substeps: [
        { id: "pump", label: "Look up 2915-01-447, hydraulic pump", status: "done" },
        { id: "stock", label: "Reserve stock at the Hangar 3 store", status: "active", detail: "3 of 7 line items" },
      ],
    },
    { id: "approve", label: "Send WO-2231 for approval", status: "pending" },
  ]}
/>
```

## Props

### AgentPlan

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` (required) | `PlanStep[]` |  | The whole plan, passed again on every change. Steps are matched by id, so edits animate instead of re-rendering the list. |
| `title` | `ReactNode` | `"Plan"` | What the plan is for. |
| `open` | `boolean` |  | Controlled open state. Closed, the header keeps showing the current step. |
| `defaultOpen` | `boolean` | `true` | Uncontrolled initial open state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the plan opens or collapses. |

### PlanStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable across edits. A new id is an added step; a missing one is a removed step. |
| `label` (required) | `ReactNode` |  | The step, as a short imperative. A changed label crossfades in place. |
| `status` (required) | `"pending" \| "active" \| "done" \| "failed" \| "skipped"` |  | Active labels carry a sheen; done draws a tick; skipped is struck through. |
| `detail` | `ReactNode` |  | One line under an active or failed step: progress, a file, the reason it failed. |
| `substeps` | `PlanStep[]` |  | Nested steps. Open while the parent is active or failed, folded once it's done, until someone toggles them. |

## Behavior

- Steps the agent adds mid-run grow in and hold a faint wash for a second, so the edit can be found; removed steps fold away sideways.
- Substeps follow the work: open while their parent runs, folded to a 3/3 count once it's done. Toggling by hand wins from then on.
- Collapsed, the header shows the current step (or the failed one, in red) beside a rolling done count and a thin progress bar that turns green at the end.
- An empty plan says “Drafting a plan” instead of showing an empty box.

## Motion

- Step nodes swap on the pop spring from 0.6 scale; the tick and cross draw in 300ms on the expo ease-out.
- Added and removed steps animate height and opacity over 280ms (removal 200ms, easing in, 4px to the left). Details and substeps open the same way.
- Counts roll and the progress bar fills over 500ms on the in-out quart. The active label carries a 2s sheen, and only the active one.
- Reduced motion keeps opacity fades and drops height, travel, blur, sheen and path drawing.

## Accessibility

- An ordered list; the active step has aria-current="step", and every step ends with its status in words for screen readers.
- A polite status region announces the current step and its position (“Step 4 of 6 in progress: …”), and “All 6 steps done” at the end, without reading every tick.
- Steps with substeps are buttons with aria-expanded; the plan header is a disclosure button with the done count in its name.
