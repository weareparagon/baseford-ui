# File Thumbnail

File card by type that keeps the extension visible and shows upload progress.

```bash
npx shadcn@latest add weareparagon/baseford-ui/file-thumbnail
```

Source: [components/ui/file-thumbnail.tsx](../components/ui/file-thumbnail.tsx)

## Usage

```tsx
import { FileThumbnail } from "@/components/ui/file-thumbnail";

<FileThumbnail
  name="WO-2231-pump-replacement-signed-off-by-quality.xlsx"
  size={2_400_000}
  status={upload.status}
  progress={upload.progress}
  onRemove={() => cancel(upload.id)}
  onRetry={() => retry(upload.id)}
/>
```

## Props

### FileThumbnail

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | File name. The start truncates in the middle; the last characters and the extension always show. |
| `size` | `number` |  | Bytes, shown as "2.4 MB". |
| `type` | `string` |  | MIME type, used when the extension doesn't identify the kind. |
| `previewUrl` | `string` |  | Shows the image itself, fading in over the type glyph once decoded. |
| `layout` | `"row" \| "tile"` | `"row"` | A 56px row for attachments and lists, or a card with a 4:3 preview for grids. |
| `status` | `"idle" \| "uploading" \| "error"` | `"idle"` | Uploading veils the preview with a progress ring; error turns it red with a cross. |
| `progress` | `number` |  | 0–1 while uploading. Undefined shows a spinning arc instead. |
| `error` | `string` | `"Upload failed"` | Replaces the size when status is error. |
| `href` | `string` |  | Makes the whole card a link that opens the file in a new tab. |
| `onOpen` | `() => void` |  | Makes the whole card a button. |
| `onRemove` | `() => void` |  | Adds the remove button, labeled Cancel upload while uploading. |
| `onRetry` | `() => void` |  | Adds a retry button when the upload failed. |
| `appear` | `boolean` | `false` | Enter with a short rise and scale, for a file that was just added. |

### fileKind / formatBytes / splitName

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fileKind(name, mime?)` | `FileKind` |  | pdf, image, sheet, doc, slides, code, archive, audio, video or other. |
| `formatBytes(bytes)` | `string` |  | Decimal units: 18400 → "18 KB", 2400000 → "2.4 MB". |
| `splitName(name)` | `[base, ext]` |  | Dotfiles and names without a dot have no extension. |

## Behavior

- Middle truncation is pure CSS: the head of the name shrinks with an ellipsis while the last six characters and the extension never do, so two long names from the same export stay tellable apart.
- Finishing an upload plays its own moment (the ring completes, a check draws) for about a second before the card settles to the file's size.
- The whole card is the open target when href or onOpen is set; remove and retry sit above it. On a tile they appear on hover or focus, and are always visible on touch or when something needs attention.
- A preview that fails to load falls back to the type glyph at the same size, never a broken image.

## Motion

- Progress springs to each reported value (stiffness 140, damping 24), so bursty upload events read as steady motion; the percentage rolls with NumberFlow.
- The check and the error cross draw their paths in 300ms; the veil fades in 150ms and out over 300ms once done.
- Removal exits at 96% scale in 140ms; with appear, new files rise 4px from 96% on the soft spring. Reduced motion keeps fades and sets the ring directly.

## Accessibility

- Each card is a group named by the full file name and described by its size or status; the truncated name is hidden from assistive tech in favor of the whole one.
- Uploads expose a progressbar with the percentage; completion and failure are announced politely.
- Buttons carry the file name ("Cancel upload of brand-guidelines-2026.pdf") and have 44px touch targets.
