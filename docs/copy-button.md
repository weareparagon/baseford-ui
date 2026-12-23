# Copy Button

Copies on press, draws a tick, holds its width and reverts on its own.

```bash
npx shadcn@latest add weareparagon/baseford-ui/copy-button
```

Source: [components/ui/copy-button.tsx](../components/ui/copy-button.tsx)

## Usage

```tsx
import { CopyButton } from "@/components/ui/copy-button";

<CopyButton value="npx shadcn@latest add weareparagon/baseford-ui/copy-button" />

// Resolve the value at press time, and say it your way.
<CopyButton
  value={() => fetch("/api/share").then((r) => r.text())}
  label="Copy link"
  copiedLabel="Link copied"
/>
```

## Props

### CopyButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string \| () => string \| Promise<string>` |  | The text to copy, or a function that returns it when pressed. An empty string disables the button. |
| `label` | `string` | `"Copy"` | Resting label. Also the accessible name when iconOnly. |
| `copiedLabel` | `string` | `"Copied"` | Shown and announced after a successful copy. |
| `failedLabel` | `string` | `"Failed"` | Shown and announced when the clipboard refuses. |
| `iconOnly` | `boolean` | `false` | Square button with just the icon. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `variant` | `"secondary" \| "ghost"` | `"secondary"` | Bordered surface, or no chrome until hover. |
| `timeout` | `number` | `2000` | Milliseconds before returning to rest. Pressing again restarts it. |
| `onCopied` | `(text: string) => void` |  | Called with the text that reached the clipboard. |
| `onError` | `(error: unknown) => void` |  | Called when resolving the value or writing it fails. |

### useCopy

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `timeout` | `number` | `2000` | Same lifecycle without the button. Returns { state, copy }. |
| `onCopied` | `(text: string) => void` |  | Called after a successful copy. |
| `onError` | `(error: unknown) => void` |  | Called when the copy fails. |

## Behavior

- Every label is laid out in the same grid cell, so the button is as wide as its longest label and nothing around it moves when the text changes.
- An empty value never reports success: it disables the button instead of pretending.
- Falls back to a hidden textarea and execCommand where the async clipboard is missing (plain http, some iframes).
- Pressing again while it says Copied restarts the timer rather than stacking another one.

## Motion

- Icon swaps on the pop spring, scaling from 0.5 with a 3px blur; the tick draws its path in 320ms on the expo ease-out.
- The label slides 6px up and out while the next arrives from below, 220ms, so the change reads as a replacement, not a flash.
- Press scales to 0.97 in 75ms. Reduced motion keeps a 150ms crossfade and drops scale, blur, travel and the path draw.

## Accessibility

- A native button. With iconOnly, the current label is its accessible name.
- A polite live region beside the button announces Copied or Failed, because a changed button label alone is not read out.
- Disabled while empty, so it drops out of the tab order instead of doing nothing.
