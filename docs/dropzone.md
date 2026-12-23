# Dropzone

Lights up when files cross the window, seals its dashes, names every rejection.

```bash
npx shadcn@latest add weareparagon/baseford-ui/dropzone
```

Source: [components/ui/dropzone.tsx](../components/ui/dropzone.tsx)

## Usage

```tsx
import { Dropzone } from "@/components/ui/dropzone";

<Dropzone
  accept={["image/*", ".pdf"]}
  maxSize={10 * 1024 * 1024}
  onFilesAccepted={(files) => upload(files)}
/>
```

## Props

### Dropzone

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `accept` | `string \| string[]` |  | MIME types, wildcards and extensions ("image/*", "application/pdf", ".csv"). Also filters the picker and writes the hint. |
| `maxSize` | `number` |  | Largest file in bytes. Bigger files are rejected with their size and the limit. |
| `maxFiles` | `number` |  | Most files taken from one drop, pick or paste; the rest are rejected by name. Pass limit − current count to cap a list. |
| `multiple` | `boolean` | `true` | Allow more than one file. When false, dragging several shows "One file at a time" before the drop. |
| `onFilesAccepted` | `(files: File[]) => void` |  | Called with the files that passed. |
| `onFilesRejected` | `(rejections: FileRejection[]) => void` |  | Called with { file, reason: "type" \| "size" \| "empty" \| "count", message } for each file that didn't. |
| `paste` | `"document" \| "focus" \| false` | `"document"` | Where ⌘V lands. "document" takes pastes anywhere on the page except while typing in a field; use it on one zone per page. |
| `size` | `"sm" \| "md"` | `"md"` | A tall stacked zone, or a 64px row with a Browse button for forms. |
| `disabled` | `boolean` | `false` | Ignores drags, pastes and presses, and drops out of the tab order. |
| `error` | `ReactNode` |  | A message from the form ("Attach at least one receipt"). Replaces the hint and marks the zone invalid. |
| `title` | `ReactNode` |  | Replaces the resting headline. Drag and result headlines still take over while they apply. |
| `hint` | `ReactNode` |  | Replaces the generated "Images or PDF, up to 10 MB each" line. |
| `label` | `string` | `"Choose files"` | Accessible name of the zone's button. |
| `browseLabel` | `string` | `"Browse"` | Text of the compact size's button, such as "Replace" once a file is in. |

### validateFiles

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `files` (required) | `File[]` |  | The same rules without the zone, for your own inputs. Returns { accepted, rejected }. |
| `rules` | `{ accept?, maxSize?, maxFiles?, multiple? }` |  | Each rejection carries a sentence that names the file. summarizeRejections(rejected, rules) folds several into one line. |

## Behavior

- Files dragged anywhere over the window arm every zone on the page; a drop that misses is swallowed, so a stray file never replaces the form in the tab.
- The drag is judged on MIME type before the drop (a wrong type turns the zone red and says what's allowed); name, size and empty-file checks run on the drop, where the file is known.
- A mixed drop keeps what passed: the headline says "2 files added" while the hint names the file that didn't, or tallies several ("3 files weren't added: 2 unsupported, 1 over 10 MB").
- Pasted screenshots arrive as image.png and are renamed "Pasted image 14.26.38.png". Long names are truncated in the middle so the extension stays visible.
- The rejection message stays until the next drag, pick or paste, or Escape; picking the same file twice in a row still counts.

## Motion

- The border is an SVG stroke whose dashes stretch from 5/4 to 9/0 in 300ms on the expo ease-out, so it seals into a solid line as files arrive.
- The icon tile lifts 4px on the snappy spring while files are over the window; with several files over the zone two pages fan out behind it (±9°, ±7px), telling you it's more than one.
- Headlines swap in a fixed box with a 5px rise and 2px blur over 220ms; success draws a tick in 320ms. Reduced motion keeps 150ms crossfades and drops lift, fan, blur and the dash morph.

## Accessibility

- The whole zone is one native button: click, Enter or Space opens the picker. Its description is the hint, or the error when there is one.
- A polite live region announces what was added and what wasn't, in the same words the zone shows.
- On touch screens the headline becomes "Choose files" and the paste hint is hidden, since neither dragging nor ⌘V applies.
