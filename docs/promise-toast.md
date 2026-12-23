# Promise Toast

One toast follows async work: spinner, live progress, then a tick drawn in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/promise-toast
```

Source: [components/ui/promise-toast.tsx](../components/ui/promise-toast.tsx)

## Usage

```tsx
import { ToastProvider, Toaster, usePromiseToast } from "@/components/ui/promise-toast";

// ToastProvider and Toaster once near the root, then:
const { promise } = usePromiseToast();

promise(
  ({ progress, signal }) => sendProgram(file, machine, { signal, onProgress: (p) => progress(p) }),
  {
    loading: `Uploading ${file.name} to ${machine}`,
    success: { title: `Uploaded ${file.name}`, description: "Queued for shift 3" },
    error: (e) => ({ title: "Upload stopped", description: e.message }),
  },
  { cancel: true, retry: true },
);
```

## Props

### usePromiseToast

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `promise` | `(task, messages, options?) => Promise<T>` |  | Opens a loading toast, follows the task and settles it in place. Returns the first attempt's promise. |
| `close` | `(id?: string) => void` |  | Closes a toast, or all of them. |

### task

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `task` (required) | `Promise<T> \| (ctx: { progress, signal }) => Promise<T>` |  | The work. Pass a function to report progress, support Cancel and allow Try again. |
| `ctx.progress` | `(value: number, description?: ReactNode) => void` |  | Report 0–1 and optionally new detail such as “2.4 of 6.1 MB”. Painted at most once per frame. |
| `ctx.signal` | `AbortSignal` |  | Aborted when the person presses Cancel. Hand it to fetch. |

### messages

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` (required) | `string \| ToastOptions` |  | Shown while the task runs. |
| `success` (required) | `string \| ToastOptions \| (value) => …` |  | Replaces the loading copy when it resolves. |
| `error` (required) | `string \| ToastOptions \| (error) => …` |  | Replaces it when it rejects. Say what happened and what to do. |
| `canceled` | `string \| ToastOptions` | `"Canceled"` | Shown after Cancel, for 3 seconds. |

### options

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `cancel` | `boolean \| string` | `false` | A Cancel action while loading; a string sets its label. Needs a task function. |
| `retry` | `boolean \| string` | `false` | A Try again action on failure that reruns the task in the same toast. |
| `minDuration` | `number` | `600` | Milliseconds the spinner shows at least, so a fast success still reads as loading then done. |
| `id` | `string` |  | Reuse to run again in an existing toast. |
| `onSuccess` | `(value: T) => void` |  | Called after each successful attempt. |
| `onError` | `(error: unknown) => void` |  | Called after each failed attempt. |

## Behavior

- Loading never times out; success closes after 5 seconds, failure after 8 with its Try again action, which restarts the same toast at loading instead of stacking a new one.
- Cancel aborts the signal and ignores a late result, so a slow response can't flip a canceled toast to success.
- Each state replaces all of the previous copy, and the card animates to the new height, so a two-line error never leaves a stale progress line behind.
- Dismissing a loading toast hides it without stopping the work. On a narrow toast the action drops under the copy instead of squeezing it.

## Motion

- The loading arc spins linearly; when the task settles it glides to rest at the top over 450ms, closes into a circle and the tick or cross draws in 280ms, tinting success or danger.
- Progress runs along a 2px bar on the bottom edge with a 300ms ease and a rolling percentage; on success the bar fills and fades, on failure it holds where it stopped.
- The copy swaps with a 4px lift and a 2px blur over 220ms. Reduced motion keeps a still arc that pulses its opacity, and crossfades the rest.

## Accessibility

- Renders in the toast region, which is a polite live region, so each state change is announced; set priority: "high" on the error message when the failure blocks the person.
- Cancel and Try again are real buttons reachable with Tab after F6; Escape dismisses the focused toast.
- The percentage is visible text, not only the bar, so progress doesn't depend on seeing a line grow.
