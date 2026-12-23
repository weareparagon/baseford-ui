# Task List

A long application as sections of tasks with statuses, dependencies and a gated submit.

```bash
npx shadcn@latest add weareparagon/baseford-ui/task-list
```

Source: [components/ui/task-list.tsx](../components/ui/task-list.tsx)

## Usage

```tsx
import { TaskList } from "@/components/ui/task-list";

const sections = [
  { id: "facility", title: "Applicant and facility", tasks: [
    { id: "operator", title: "Operator details", href: "/apply/operator", status: "completed" },
  ] },
  { id: "emissions", title: "Equipment and emissions", tasks: [
    { id: "units", title: "Emission units", href: "/apply/units", status: "in-progress" },
    { id: "calcs", title: "Calculations", href: "/apply/calcs", dependsOn: ["units"] },
  ] },
];

<TaskList sections={sections} onSubmit={send} />
```

## Props

### TaskList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sections` (required) | `TaskListSectionDef[]` |  | Sections of tasks: { id, title, href, status, hint, dependsOn, optional, blockedReason }. |
| `onTaskSelect` | `(task: ResolvedTask, event: MouseEvent) => void` |  | Runs when a task is pressed. preventDefault to route it yourself. |
| `onSubmit` | `() => void` |  | Runs when the submit action is pressed with nothing required remaining. |
| `submitLabel` | `string` | `"Submit application"` | Label of the submit action. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | Heading level of section titles. |
| `numbered` | `boolean` | `true` | Number the sections. |
| `labels` | `TaskListLabels` |  | Status words and the summary, blocked and remaining sentences. |
| `children` | `ReactNode` |  | Place TaskListSummary, TaskListSection and TaskListSubmit yourself. Defaults to all three. |

### TaskListSummary

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Draws "3 of 9 sections complete" and one filling segment per section. |

### TaskListSection

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `section` (required) | `string` |  | The id of a section in sections. |
| `children` | `ReactNode` |  | TaskListItems, to order or wrap them yourself. Defaults to every task. |

### TaskListItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `task` (required) | `string` |  | The id of a task in sections. |

### TaskListStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"not-started" \| "in-progress" \| "completed" \| "cannot-start" \| "needs-attention"` |  | The tag: a shape and a word in a box as wide as the longest status. |
| `labels` | `Partial<Record<TaskStatus, string>>` |  | Override the words. |

### TaskListSubmit

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onSubmit` | `() => void` |  | Runs only when every required task is completed. |
| `submitting` | `boolean` | `false` | Ignores presses while your request is out. |
| `maxRemaining` | `number` | `3` | Remaining tasks named before "and 2 more". |

### summarizeTaskList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sections` (required) | `TaskListSectionDef[]` |  | Pure. Returns each task's effective status, section roll-ups, remaining required tasks and canSubmit. useTaskList() gives the same inside the tree. |

## Behavior

- A task whose dependsOn tasks are not all completed becomes "Cannot start yet": it is plain text, not a link, and says which tasks to complete first.
- Optional tasks are marked and never hold up their section or the submit action.
- While required tasks remain, the submit action lists them (workable ones first) as jump links; pressing it moves focus to that list instead of doing nothing.
- Long titles and hints wrap; the status column keeps its width, so the tags stay in one line down the page.

## Motion

- A changed status swaps inside a fixed box: 150ms fade with a 4px rise, and the completed tick draws in 200ms.
- Summary segments fill with a 200ms scaleX on the expo ease-out; the remaining panel closes on height in 180ms when the last task is done.
- Reduced motion keeps the fades and removes the rise, the draw, the fill and the height change.

## Accessibility

- Sections are headed regions in an ordered list; tasks are list items. Each link is described by its hint and its status.
- Statuses pair a distinct shape with the word, so none depends on color.
- The section count is repeated in a polite status region. The gated submit uses aria-disabled, stays focusable and is described by the remaining list.
