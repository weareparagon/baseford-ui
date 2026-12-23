# Upload List

Per-file progress with smoothed speed and time left, retry, and a tick on finish.

```bash
npx shadcn@latest add weareparagon/baseford-ui/upload-list
```

Source: [components/ui/upload-list.tsx](../components/ui/upload-list.tsx)

## Usage

```tsx
import { Dropzone } from "@/components/ui/dropzone";


const { add, ...uploads } = useUploads({
  upload: (file, { signal, onProgress }) => putToStorage(file, { signal, onProgress }),
});

<Dropzone onFilesAccepted={add} />
<UploadList {...uploads} />
```

## Props

### UploadList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `UploadItem[]` |  | { id, name, size, loaded, status, speed?, error?, thumbnail? } with status "queued" \| "uploading" \| "processing" \| "done" \| "error". |
| `onCancel` | `(id: string) => void` |  | Shows a cancel button on queued, uploading and processing rows. |
| `onRetry` | `(id: string) => void` |  | Shows a retry button on failed rows. |
| `onRemove` | `(id: string) => void` |  | Shows a remove button on finished and failed rows. |
| `onCancelAll` | `() => void` |  | The summary's action while anything is running. |
| `onRetryAll` | `() => void` |  | The summary's action once only failures are left. |
| `onClearCompleted` | `() => void` |  | The summary's action once everything is done. |
| `summary` | `boolean` | `items.length > 1` | The header with the count, time left and bytes; its hairline is the overall progress. |
| `empty` | `ReactNode` |  | Rendered inside the card when there are no items. Without it the list takes no visual space. |
| `label` | `string` | `"Uploads"` | Accessible name of the list. |

### useUploads

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `upload` (required) | `(file, { signal, onProgress, onProcessing }) => Promise` |  | Sends one file. Report bytes with onProgress, call onProcessing when the bytes are up but the server is still working, and stop when the signal aborts. |
| `concurrency` | `number` | `3` | Uploads in flight at once; the rest wait as "Waiting". Returns { items, add, onCancel, onRetry, onRemove, onCancelAll, onRetryAll, onClearCompleted }. |

## Behavior

- Speed is measured over a sliding 3s window and eased, so time left settles instead of jumping every tick; until there's enough data the row says Starting….
- Progress re-renders at most once a frame however often the uploader reports. Cancel aborts the request through its AbortController and the row leaves; images get a preview that's revoked when the row goes.
- Failures keep the row with the reason in full (errors wrap, never truncate) and a retry that starts over. With only failures left the header offers Retry all.
- Names truncate in the middle at any width, so onboarding-walk…through.mov keeps its extension. The header leads with time left so it survives a phone's width.

## Motion

- The fill scales from the left over 300ms; on finish it completes, then the bar folds away (grid rows, 240ms, 300ms delay) before a success badge pops on the pop spring and its tick draws in 300ms.
- Rows enter by growing from 0 height with a 2px blur clearing over 260ms and leave in 180ms; the rest glide into place on the soft spring. Retry spins its arrow one turn per press.
- Processing swaps the fill for the indeterminate sweep. Reduced motion keeps opacity fades, drops height, blur, spin and spring, and turns the sweep into a slow pulse.

## Accessibility

- Each bar is a Base UI progressbar labeled "Uploading <name>" whose value text includes time left; processing is announced as indeterminate.
- Every button names its file: "Cancel upload of q3-forecast.xlsx", "Retry …", "Remove …". They draw at 28px and grow to 44px on touch.
- A polite live region announces transitions, not ticks: each file uploaded or failed with its reason, then All uploads complete.
