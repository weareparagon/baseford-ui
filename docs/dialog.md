# Dialog

Rises from .97 on the expo curve, scrolls inside with edge hairlines, nudges when refused.

```bash
npx shadcn@latest add weareparagon/baseford-ui/dialog
```

Source: [components/ui/dialog.tsx](../components/ui/dialog.tsx)

## Usage

```tsx
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogBody, DialogFooter, DialogClose,
} from "@/components/ui/dialog";

<Dialog dismissible={!dirty}>
  <DialogTrigger render={<Button />}>Rename</DialogTrigger>
  <DialogContent size="sm">
    <DialogHeader>
      <DialogTitle>Rename machine</DialogTitle>
      <DialogDescription>The new tag shows on the machine HMI.</DialogDescription>
    </DialogHeader>
    <DialogBody>…</DialogBody>
    <DialogFooter>
      <DialogClose>Cancel</DialogClose>
      <Button variant="primary" type="submit">Save changes</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

## Props

### Dialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. Pair with onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called with the reason (escape-key, outside-press, close-press…). Call details.cancel() to keep it open. |
| `dismissible` | `boolean` | `true` | Whether a backdrop click closes it. When false the dialog nudges instead; Escape and Close still work. |
| `modal` | `boolean \| "trap-focus"` | `true` | Trap focus and lock page scroll, trap focus only, or neither. |

### DialogContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 400px for a confirm, 520px for a form, 720px for content. |
| `showCloseButton` | `boolean` | `true` | The × in the top-right corner. |
| `closeLabel` | `string` | `"Close"` | Accessible name of the × button. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Portal target. The backdrop and viewport become absolute to it. |
| `initialFocus` | `boolean \| RefObject \| (type) => HTMLElement` |  | Where focus goes on open. Defaults to the first tabbable element. |
| `finalFocus` | `boolean \| RefObject \| (type) => HTMLElement` |  | Where focus goes on close. Defaults to the trigger. |
| `backdropClassName` | `string` |  | Classes for the backdrop. |

### DialogHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Title and description stack. Leaves room for the × when it is shown. |

### DialogTitle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | An h2 that names the dialog. |

### DialogDescription

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A paragraph linked as the dialog's description. |

### DialogBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The scrolling region. Edge hairlines appear only while content is hidden past them. |

### DialogFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Actions, right-aligned. On phones they share the row and grow to 40px. |

### DialogClose

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "ghost"` | `"secondary"` | Button look, unless you pass your own with render. |
| `render` | `ReactElement` |  | Put the close behavior on your own button. |

### useDialogNudge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `()` | `() => void` |  | Returns a function that nudges the open dialog, for when you cancel a close yourself. |

## Behavior

- Header and footer never scroll; the body does, with overscroll contained. A hairline fades in at each edge only while there is more content past it, so a short dialog stays clean.
- With dismissible false a stray backdrop click nudges the dialog instead of discarding input. Use it once a form is dirty; Escape and the close button still work.
- A dialog opened from this one pushes it back to 96% and dims it, and only the front one has a backdrop.
- On phones it anchors to the bottom edge above the safe area, and footer buttons split the row at 40px tall.
- When the body overflows and has nothing focusable, it joins the tab order so the keyboard can scroll it.

## Motion

- Enter: opacity, scale .97 → 1 and a 6px rise, 260ms on the expo ease-out. Exit: opacity and scale .98, 160ms, no travel.
- Backdrop fades 200ms in, 150ms out. On phones the popup rises 16px from the bottom instead of growing.
- The refusal nudge swells 1.5% and settles in 280ms. The × presses to .92.
- Reduced motion: transitions collapse to instant and the nudge is skipped; nothing is hidden.

## Accessibility

- role=dialog with aria-labelledby and aria-describedby from Title and Description; focus is trapped and the page behind is inert.
- Focus lands on the first field (the × is last in the DOM), Escape closes the top dialog only, and focus returns to the trigger.
- The × has an accessible name and a 44px touch target; the trigger shows its pressed look while its dialog is open.
