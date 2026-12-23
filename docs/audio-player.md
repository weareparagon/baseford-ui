# Audio Player

Compact player whose waveform fills as it plays, with drag-to-seek and speed.

```bash
npx shadcn@latest add weareparagon/baseford-ui/audio-player
```

Source: [components/ui/audio-player.tsx](../components/ui/audio-player.tsx)

## Usage

```tsx
import { AudioPlayer } from "@/components/ui/audio-player";

<AudioPlayer
  src={note.audioUrl}
  peaks={note.peaks}
  duration={note.duration}
  label="Handover note from Rosa Okafor, 21:58 UTC"
/>
```

## Props

### AudioPlayer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` (required) | `string` |  | The audio file. |
| `peaks` | `number[]` |  | Loudness per slice, 0–1, any length (resampled to the bar count). Decoded from src when missing, which needs CORS. |
| `bars` | `number` | `48` | Most bars drawn; fewer on narrow widths so bars never merge into a block. |
| `duration` | `number` |  | Known length in seconds, shown before metadata arrives. Pair with preload="none". |
| `label` | `string` | `"Audio"` | Names the group, the play button and the seek slider. |
| `rates` | `number[]` | `[1, 1.5, 2]` | Speeds the chip cycles through. One value hides the chip. |
| `exclusive` | `boolean` | `true` | Starting this player pauses every other one on the page. |
| `variant` | `"card" \| "bare"` | `"card"` | Its own surface, or none for sitting inside a chat bubble or row. |
| `playStyle` | `"solid" \| "soft"` | `"solid"` | Soft quiets the play button when another control on the row is the primary action. |
| `preload` | `"none" \| "metadata" \| "auto"` | `"metadata"` | How much to fetch before the first play. |
| `onEnded` | `() => void` |  | Called when playback reaches the end (it then rewinds to the start). |
| `audioRef` | `Ref<HTMLAudioElement>` |  | The native element. |

### computePeaks

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `source` (required) | `string \| Blob \| ArrayBuffer` |  | Decodes audio and returns loudness values, RMS per slice normalized to the 95th percentile. Run it at upload and store the result. |
| `count` | `number` | `64` | How many values to return. |

## Behavior

- Hovering the waveform previews up to the pointer and the time readout shows where you'd land; dragging seeks on release, so playback never stutters mid-drag.
- The time reads the total until playback starts, then elapsed; a seek before the file has loaded is remembered and shown instead of silently dropped.
- At the end it rewinds to the start, so the next press plays it again. Starting one player pauses the others.
- Peaks are optional: without them the file is decoded once per page (shared between players) and the bars rise in when ready. A file that won't load says so and the button becomes a retry.

## Motion

- The fill is a clip on a second copy of the bars, updated every frame while playing, so it moves through each bar instead of jumping bar to bar.
- Play morphs into pause over 200ms; the speed chip's label slides 8px up and out while the next arrives from below (200ms). The rewind at the end eases back over 400ms.
- Decoded bars rise from the center line with a 6ms left-to-right stagger, once. Reduced motion keeps crossfades and drops the morph, slide and rise.

## Accessibility

- The waveform is a Base UI slider named "Seek …": arrows jump 5s, Page keys 15s, Home and End go to the ends, Space plays or pauses; its value is spoken as "12 seconds of 58 seconds".
- The play button's label includes what it plays ("Play radio log from R. Okafor"), so several players in a thread stay distinct.
- A focus ring wraps the whole waveform and the playhead appears while it's focused; the speed chip says the current and next speed.
