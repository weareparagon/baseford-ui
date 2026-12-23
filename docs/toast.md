# Toast

Stacked toasts that fan out on hover, swipe away and update in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/toast
```

Source: [components/ui/toast.tsx](../components/ui/toast.tsx)

## Usage

```tsx
import { ToastProvider, Toaster, useToast } from "@/components/ui/toast";

// Once, near the root.
<ToastProvider>
  <App />
  <Toaster position="bottom-right" />
</ToastProvider>

// Anywhere inside it.
const toast = useToast();

const id = toast.add({
  title: "Archived TC-29-11-04 pump removal.pdf",
  action: {
    label: "Undo",
    onClick: (e) => {
      e.preventDefault(); // keep it open and turn it into the confirmation
      restore();
      toast.update(id, { tone: "success", title: "Restored TC-29-11-04 pump removal.pdf", action: undefined });
    },
  },
});
```

## Props

### ToastProvider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `limit` | `number` | `3` | How many are visible at once. Older toasts fade out behind the stack instead of piling up. |
| `timeout` | `number` | `5000` | Fallback auto-dismiss time in milliseconds. |
| `manager` | `ReturnType<typeof createToastManager>` |  | A manager created outside React, so API clients and stores can raise toasts too. |

### Toaster

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `"top-left" \| "top-center" \| "top-right" \| "bottom-left" \| "bottom-center" \| "bottom-right"` | `"bottom-right"` | The corner or edge the stack grows from. Swipe directions follow it. |
| `contained` | `boolean` | `false` | Position inside the nearest positioned ancestor instead of fixed to the window. For previews and embedded panels. |
| `container` | `HTMLElement \| null` |  | Where the portal mounts when not contained. Defaults to document.body. |

### useToast

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `add` | `(options: ToastOptions) => string` |  | Shows a toast and returns its id. Reusing an id updates that toast and replays a small nudge instead of stacking a duplicate. |
| `update` | `(id: string, patch: ToastOptions) => void` |  | Changes only the fields you pass. A new tone without a timeout gets that tone's default. |
| `close` | `(id?: string) => void` |  | Closes one toast, or all of them with no id. |
| `toasts` | `ToastObject[]` |  | The current list, for badges and counts. |

### ToastOptions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` |  | One line of what happened. |
| `description` | `ReactNode` |  | Optional detail: where it went, or what to do. |
| `tone` | `"neutral" \| "success" \| "error" \| "warning" \| "info" \| "loading"` | `"neutral"` | Sets the icon. Loading, success and error share one ring that closes and draws its mark. |
| `action` | `{ label: string; onClick: (e) => void }` |  | One button. Closes the toast after it runs unless you call e.preventDefault(). |
| `icon` | `ReactNode \| false` |  | Replace the tone's icon, or hide it. |
| `progress` | `number` |  | 0–1. Adds a bar along the bottom edge and a rolling percentage. |
| `timeout` | `number` |  | Milliseconds; 0 keeps it open. Defaults: 5s, 7s for errors and warnings, 8s with an action, never while loading. |
| `priority` | `"low" \| "high"` | `"low"` | High interrupts the screen reader. Save it for failures the person must act on. |
| `dismissible` | `boolean` | `true` | Show the close button. Swipe and Escape still work. |
| `id` | `string` |  | Reuse to update in place. |

## Behavior

- Past the limit, the oldest toast fades out behind the stack rather than being pushed off screen, and comes back if a newer one closes.
- Timers pause while the stack is hovered or focused and while the window is in the background, so nothing expires unread.
- Toasts behind the front one clamp to its height and hide their content; long titles and descriptions wrap rather than truncate, and the stack re-measures when content changes.
- Updating a toast swaps its copy in place and the card animates to its new height, so an Undo can become its own confirmation without a second toast.

## Motion

- Enters from its edge with a 420ms expo ease-out; older toasts step back 8px and scale by 0.05 per level, their surface darkening toward the page for depth.
- Hover fans the stack out with 8px gaps on the same curve; a swipe follows the finger 1:1, rubber-bands against the wrong direction and exits the way it was thrown.
- Closing fades and drops 10px in 200ms. Loading, success and error share one ring: the spinning arc glides to rest at the top, closes, then the tick or cross draws in 280ms.
- Reduced motion removes the slides, spins and draws; toasts appear and leave in place and the loading ring pulses its opacity instead.

## Accessibility

- The stack is a labeled region with a polite live region; high-priority toasts announce assertively.
- F6 jumps into the stack from anywhere; Tab moves between toasts and their buttons, Escape closes the focused toast and returns focus to where you were.
- Every toast has a close button labeled Dismiss notification with a 44px touch target, so swiping is never the only way out.
