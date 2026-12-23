# Log Viewer

Streaming logs that follow the tail, pause when you scroll up, and count what you missed.

```bash
npx shadcn@latest add weareparagon/baseford-ui/log-viewer
```

Source: [components/ui/log-viewer.tsx](../components/ui/log-viewer.tsx)

## Usage

```tsx
import { LogViewer } from "@/components/ui/log-viewer";

<LogViewer lines={lines} streaming={shift.live} label="cell-1 gateway logs" />

// Keep the filters in the URL.
<LogViewer
  lines={lines}
  levels={levels}
  onLevelsChange={setLevels}
  query={q}
  onQueryChange={setQ}
/>
```

## Props

### LogViewer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `lines` (required) | `LogLine[]` |  | { id, time, level, message, source? }. Cap the buffer yourself (a few thousand lines); rows off screen skip layout and paint. |
| `streaming` | `boolean` | `false` | Lines are still arriving: the live dot pulses while following, and an empty log says it's waiting. |
| `follow` | `boolean` |  | Stick to the newest line (controlled). Scrolling up turns it off; scrolling back to the end turns it on. |
| `defaultFollow` | `boolean` | `true` | Following at mount (uncontrolled). |
| `onFollowChange` | `(follow: boolean) => void` |  | Called when following starts or stops, by the toggle, the pill or a scroll. |
| `wrap` | `boolean` |  | Soft-wrap long lines under the message column (controlled). Off, lines scroll sideways. |
| `defaultWrap` | `boolean` | `false` | Wrapping at mount (uncontrolled). |
| `onWrapChange` | `(wrap: boolean) => void` |  | Called when the wrap toggle changes. |
| `levels` | `LogLevel[]` |  | Levels shown (controlled): "error", "warn", "info", "debug". |
| `defaultLevels` | `LogLevel[]` | `all four` | Levels shown at mount (uncontrolled). |
| `onLevelsChange` | `(levels: LogLevel[]) => void` |  | Called when a level chip is toggled or filters are cleared. |
| `query` | `string` |  | Filter text (controlled). Hides lines that don't contain it, in the message or source, and marks the matches. |
| `defaultQuery` | `string` | `""` | Filter text at mount (uncontrolled). |
| `onQueryChange` | `(query: string) => void` |  | Called as the filter is typed or cleared. |
| `height` | `number \| string` | `320` | Height of the scrolling region. |
| `loading` | `boolean` | `false` | Skeleton lines and aria-busy while the first page loads. |
| `label` | `string` | `"Logs"` | Names the log region and its filter for screen readers. |
| `formatTime` | `(time) => string` | `HH:MM:SS.mmm` | Overrides the timestamp. The default uses the reader's local time. |

### formatLogTime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `time` (required) | `number \| Date \| string` |  | The default timestamp formatter, exported for use next to the viewer (14:03:12.408). |

## Behavior

- Following keeps the newest line in view before paint. Scrolling up by any means (wheel, touch, PageUp) pauses it; scrolling back to the end resumes it, so the toggle is rarely needed.
- While paused, a pill counts the lines that arrived since, and pressing it jumps to the end and follows again.
- Level chips count only lines that match the filter, so they answer questions like how many errors mention a timeout.
- Filtered to nothing, it says which filter did it and offers Clear filters. Empty and streaming, it says it's waiting; loading shows skeleton lines.
- Errors get a danger rail and a soft tint, warnings a rail; wrapped lines hang under the message column so timestamps stay scannable.

## Motion

- Lines that arrive after mount fade in over 200ms with @starting-style; nothing slides, so a fast stream never jitters.
- The jump pill rises 8px from 0.96 on the snappy spring and leaves in 140ms. Level counts and the new-line count roll with NumberFlow.
- The live dot pings softly only while streaming and following. Reduced motion drops the ping, the rise and the roll; the pill and counts still change, as fades.

## Accessibility

- The log is a focusable role=log region with aria-live off, so a busy stream doesn't flood a screen reader; / jumps to the filter and End resumes following.
- Level chips are a multi-select toggle group (one tab stop, arrows move) and each names its count. Follow and Wrap are toggle buttons with aria-pressed.
- Levels are spelled out for screen readers; the ERR/WRN tags and colors are visual only.
