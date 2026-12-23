# Alert Dialog

Destructive confirm that holds open while it works and explains failures in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/alert-dialog
```

Source: [components/ui/alert-dialog.tsx](../components/ui/alert-dialog.tsx)

## Usage

```tsx
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";

<AlertDialog>
  <AlertDialogTrigger render={<Button variant="danger" />}>Remove…</AlertDialogTrigger>
  <AlertDialogContent tone="danger">
    <AlertDialogTitle>Remove J-4127 from VMC-03?</AlertDialogTitle>
    <AlertDialogDescription>The program is unloaded and its pallet slot is freed.</AlertDialogDescription>
    <AlertDialogFooter>
      <AlertDialogCancel />
      <AlertDialogAction pendingLabel="Removing…" onAction={() => dequeueJob(id)}>
        Remove
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

## Props

### AlertDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called on open and close, including the close after a successful action. |

### AlertDialogContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"default" \| "danger"` | `"default"` | Danger paints the action and the icon tile red. |
| `icon` | `ReactNode` |  | A 16px glyph shown in a round tile above the title. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Portal target instead of document.body. |

### AlertDialogTitle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Name the object: “Remove J-4127 from VMC-03?”, never “Are you sure?”. |

### AlertDialogDescription

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The consequence, in one or two lines. |

### AlertDialogConfirmField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `match` (required) | `string` |  | Text that must be typed before the action unlocks. |
| `label` | `ReactNode` | `“Type <match> to confirm”` | Label above the field. |

### AlertDialogFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The buttons. The failure message opens above them when the action throws. |

### AlertDialogCancel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | `"Cancel"` | Closes without acting. Focused on open; locked while the action runs. |

### AlertDialogAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `string` |  | The verb: Delete, Revoke, Remove member. |
| `onAction` | `() => void \| Promise<unknown>` |  | Runs on press. A promise keeps the dialog open and busy until it settles; a rejection keeps it open with the error. |
| `pendingLabel` | `string` | ``${children}…`` | Label beside the spinner while the promise runs. |
| `errorMessage` | `(error: unknown) => string` | `“That didn’t go through. Try again.”` | What the failure row says. |
| `disabled` | `boolean` | `false` | Lock the action for your own reasons. |

## Behavior

- It never closes on an outside click. While the action runs, Escape and Cancel are refused, so a half-finished delete can't be walked away from.
- A rejected promise keeps the dialog open: the button returns to its verb and a message opens above the footer saying what happened. Pressing again clears it.
- With a confirm field the action stays locked until the text matches exactly; Enter in the field then runs it.
- The idle and busy labels share one grid cell, so “Delete” → “Removing…” never changes the button's width.

## Motion

- Opens like Dialog: scale .97 → 1 with a 6px rise, 260ms expo ease-out; closes in 160ms with no travel.
- The busy label arrives from 8px below with a 2px blur while the idle one leaves upward, 200ms. The error row grows with grid-template-rows over 200ms on the in-out curve.
- When the confirm text matches, a tick draws in 280ms and the locked button fades up to full strength.
- Reduced motion keeps short crossfades and drops travel, blur and the path draw.

## Accessibility

- role=alertdialog, labeled by the title and described by the description; focus is trapped and returns to the trigger.
- Focus lands on Cancel (or the confirm field when there is one), never on the destructive verb.
- The busy label and the failure message are announced through a status region and role=alert.
