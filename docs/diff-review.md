# Diff Review

Accept or reject an agent's edits hunk by hunk; decided hunks fold into a tick.

```bash
npx shadcn@latest add weareparagon/baseford-ui/diff-review
```

Source: [components/ui/diff-review.tsx](../components/ui/diff-review.tsx)

## Usage

```tsx
import { DiffReview, parsePatch } from "@/components/ui/diff-review";

const files = parsePatch(await proposal.patch());

<DiffReview
  files={files}
  title="Tighten row F cooling after INC-0417"
  onComplete={(decisions) => applyAccepted(files, decisions)}
/>
```

## Props

### DiffReview

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `files` (required) | `DiffFile[]` |  | Files with their hunks. Hunk lines keep their unified-diff prefix: "+", "-" or " ". An empty list renders the empty state. |
| `value` | `Record<string, "accepted" \| "rejected">` |  | Decisions keyed by hunkKey(file, hunk, index). A hunk missing from the record is pending. |
| `defaultValue` | `Record<string, "accepted" \| "rejected">` | `{}` | Uncontrolled starting decisions. |
| `onValueChange` | `(value) => void` |  | Called with the whole record after every accept, reject, undo or Accept all. |
| `onComplete` | `(value) => void` |  | Called when the last pending hunk is decided. Fires again if an Undo reopens one and it is decided again. |
| `title` | `string` | `"Proposed changes"` | Names the review; wraps rather than truncating. |
| `defaultFile` | `string` |  | Path of the file shown first. Defaults to the first file with pending hunks. |
| `disabled` | `boolean` | `false` | Shows the changes but blocks decisions, for while the agent is still writing. |

### parsePatch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `patch` (required) | `string` |  | git diff output for one or many files. Returns DiffFile[], with new, deleted and renamed files marked. |

### hunkKey

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(file, hunk, index)` | `string` |  | The key a hunk's decision is stored under: path#id, or path#index when the hunk has no id. |

## Behavior

- Accept all only fills pending hunks; anything already rejected stays rejected. Once nothing is pending it becomes All reviewed and stays focusable, so keyboard focus is never dropped.
- Finishing a file never switches the view by itself. A summary row appears with Next file, which opens the next file that still has pending changes.
- From the keyboard, deciding a hunk moves focus to the next pending hunk in the file, or to its own Undo when the file is done. Pointer decisions leave focus and scroll alone.
- Long lines scroll sideways inside their hunk; paths truncate the directory and keep the file name. Zero counts are left out instead of showing −0.
- The patch parser trusts each hunk header's line counts, and ends a hunk early at any line a hunk can't contain, so a bad count can't swallow the next file.

## Motion

- A decided hunk folds its body to its header: height over 280ms on the in-out curve after a 60ms beat, while the lines fade in 160ms. Undo unfolds it in 300ms ease-out.
- The status glyph pops in on the pop spring and the tick draws in 320ms. The actions slide 6px and blur out as Undo slides in, inside a slot of fixed height.
- Each file's ring fills over 300ms as its hunks are decided, then turns into a tick (or a cross when all were rejected). A hairline along the header tracks the whole review over 500ms.
- The review count rolls with NumberFlow. Reduced motion keeps 150ms fades and drops the folds' travel, the draws, the blur and the rolling.

## Accessibility

- Files are a vertical tab list: arrow keys move between files and open them, and Tab goes into the file's changes.
- Each hunk is a labeled group ("Change 2 of 3, lines 44–51") with A to accept, R to reject and U to undo while focus is inside it, listed in aria-keyshortcuts and in the footer on pointer devices.
- Added and removed lines carry hidden Added and Removed prefixes, so the diff doesn't rely on color. Folded hunk bodies are inert.
- A polite live region announces each decision ("Accepted change 1 in session.ts") and Accept all's count.
