# Popconfirm

Asks where you pressed, starts on Cancel, and waits out async confirms.

```bash
npx shadcn@latest add weareparagon/baseford-ui/popconfirm
```

Source: [components/ui/popconfirm.tsx](../components/ui/popconfirm.tsx)

## Usage

```tsx
import { Popconfirm } from "@/components/ui/popconfirm";

<Popconfirm
  tone="danger"
  title="Delete hyd-pump-no2-removal-steps.pdf?"
  description="It’s removed from the work order record. This can’t be undone."
  confirmLabel="Delete"
  successLabel="Deleted"
  onConfirm={() => api.attachments.delete(id)}
  onConfirmed={() => removeRow(id)}
>
  <button aria-label="Delete hyd-pump-no2-removal-steps.pdf"><TrashIcon /></button>
</Popconfirm>
```

## Props

### Popconfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The question, naming the thing: "Delete wo-2231-inspector-signoff.pdf?". |
| `onConfirm` (required) | `() => void \| Promise<unknown>` |  | The action. Return a promise to hold the popover open with a spinner until it settles. |
| `children` (required) | `ReactElement` |  | The trigger. It gets data-popup-open while the question is showing. |
| `description` | `ReactNode` |  | One line on the consequence. |
| `confirmLabel` | `string` | `"Confirm"` | The verb on the confirm button. |
| `cancelLabel` | `string` | `"Cancel"` | The safe action, focused on open. |
| `successLabel` | `string` | `"Done"` | Shown with a drawn tick when an async action resolves. |
| `retryLabel` | `string` | `"Try again"` | Replaces the confirm label after a failure. |
| `errorMessage` | `ReactNode \| (error) => ReactNode` | `"That didn’t go through. Try again."` | Shown inline above the buttons when the action throws or rejects. |
| `tone` | `"default" \| "danger"` | `"default"` | Solid foreground or danger fill on the confirm button and icon. |
| `icon` | `ReactNode` |  | A small mark before the title. |
| `onCancel` | `() => void` |  | Called when the question is dismissed without confirming. |
| `onConfirmed` | `() => void` |  | Called after the action succeeded and the popover has fully closed: the safe moment to remove the row. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open) => void` |  | Controlled or uncontrolled open state. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Preferred side; flips when there is no room. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Alignment along the side. |
| `successHold` | `number` | `650` | Milliseconds the success state holds before closing. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the popover. |
| `className` | `string` |  | Class for the popover surface. |

### useConfirmAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onConfirm` (required) | `() => void \| Promise<unknown>` |  | The same lifecycle without the popover. Returns { status, error, run, reset }. |
| `onDone` | `() => void` |  | Called on success, after the success beat for async actions. |
| `successHold` | `number` | `650` | Milliseconds between success and onDone. |

## Behavior

- Focus lands on Cancel, never on the destructive verb, so a stray Enter backs out.
- While an async confirm is in flight or showing its success beat, Escape, outside presses and Cancel are ignored; the buttons use aria-disabled so keyboard focus is never dropped.
- A failure keeps the question open, slides an error in above the buttons and turns the verb into Try again. The error opens by grid rows, so the popover grows instead of jumping.
- Confirm labels share one grid cell, so Delete, Deleted and Try again never change the button's width. A plain function confirms and closes on the spot with no spinner.

## Motion

- Grows from the trigger: scale 0.96, 4px drift and a 2px blur clearing over 200ms on ease-out-expo; leaves in 140ms. Keyboard dismissals are instant.
- The spinner only replaces the label after 150ms, so fast actions never flash one. On success the tick pops on the pop spring and draws its path in 300ms while the label slides up 6px.
- Reduced motion keeps short crossfades and drops scale, drift, blur and the path draw.

## Accessibility

- The popup is an alertdialog labeled by the title and described by the description, with focus trapped between its two buttons.
- Escape closes and returns focus to the trigger. A polite live region announces the pending and done states; the error is a role=alert.
