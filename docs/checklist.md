# Checklist

Tasks that strike through, then glide into Completed, with a rolling count.

```bash
npx shadcn@latest add weareparagon/baseford-ui/checklist
```

Source: [components/ui/checklist.tsx](../components/ui/checklist.tsx)

## Usage

```tsx
import { Checklist } from "@/components/ui/checklist";

<Checklist
  title="Return 4-0127 to service"
  defaultItems={[
    { id: "leak", label: "Leak check at 3,000 psi", done: false, meta: "14:30Z" },
    { id: "remove", label: "Remove failed pump", done: true },
  ]}
  removable
/>
```

## Props

### Checklist

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ChecklistItem[]` |  | { id, label, done, meta? }, controlled. |
| `defaultItems` | `ChecklistItem[]` | `[]` | The tasks, uncontrolled. |
| `onItemsChange` | `(items: ChecklistItem[]) => void` |  | Called on every check, add and remove with the whole list. |
| `title` | `string` |  | Heading with the rolling "3 of 7" count and progress bar. Also labels the list. |
| `moveCompleted` | `boolean` | `true` | Move checked tasks into a collapsible Completed section below. |
| `moveDelay` | `number` | `450` | Milliseconds between the check and the move, so the strike is seen first. Unchecking inside it cancels the move. |
| `allowAdd` | `boolean` | `true` | Show the inline Add task row. |
| `addLabel` | `string` | `"Add task"` | Label on the add row. |
| `placeholder` | `string` | `"What needs doing?"` | Placeholder in the new task field. |
| `removable` | `boolean` | `false` | A remove button per task: on hover or focus with a mouse, always visible on touch. |

## Behavior

- A checked task waits in place while its strike draws, then moves; unchecking inside that window cancels the move. Reopened tasks return to their original position in the list, not the bottom.
- The strike is a 1px background that sweeps left to right, so a task that wraps is struck line by line in reading order.
- Adding keeps the field open for the next task. Enter adds, Escape or blurring an empty field closes it, and blank tasks are never added.
- When everything is done the count and bar turn success and the open list says so; with no tasks at all it says No tasks yet above the add row.

## Motion

- The tick draws in 260ms and the strike sweeps in 300ms on the expo ease-out. The row then flies to Completed on the soft spring as a shared layout animation, while the rows around it close the gap.
- The count rolls digit by digit; the progress bar scales on the soft spring. New tasks fade in from 4px above with a 2px blur that clears.
- Reduced motion keeps the color changes and short fades, drops the flight and the sweep, and moves tasks after 150ms.

## Accessibility

- Each task is a checkbox labeled by its text, in a list labeled by the title. The remove button is named "Remove <task>".
- When a task moves while it has focus, focus goes to the next open task, so ticking down a list with Space never drops focus onto the page.
- A polite live region announces Completed, Reopened, Added and Removed with the task's name.
