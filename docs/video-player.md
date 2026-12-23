# Video Player

Custom controls over native video, with chapters, subtitles and a morphing play button.

```bash
npx shadcn@latest add weareparagon/baseford-ui/video-player
```

Source: [components/ui/video-player.tsx](../components/ui/video-player.tsx)

## Usage

```tsx
import { VideoPlayer } from "@/components/ui/video-player";

<VideoPlayer
  src="/recordings/hangar-3-cam-2.webm"
  poster="/recordings/hangar-3-cam-2.jpg"
  title="Hangar 3, camera 2, 14:00Z"
  tracks={[{ src: "/recordings/hangar-3-cam-2.en.vtt", srcLang: "en", label: "English", default: true }]}
  chapters={[
    { start: 0, title: "Tow in, bay 2" },
    { start: 94, title: "Jacking" },
  ]}
/>
```

## Props

### VideoPlayer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` (required) | `string` |  | The video file. |
| `poster` | `string` |  | Frame shown before the first play. |
| `title` | `string` |  | Shown over the poster with the duration, and used as the player's accessible name. |
| `tracks` | `VideoTrack[]` | `[]` | WebVTT subtitle tracks ({ src, srcLang, label, default }). More than one adds a Subtitles group to the settings menu. |
| `chapters` | `{ start: number; title: string }[]` |  | Splits the scrubber at each start and names the chapter in the hover preview. |
| `duration` | `number` |  | Known length in seconds, shown until metadata arrives. Pair with preload="none". |
| `aspectRatio` | `number` | `16 / 9` | Reserved before the video loads, so nothing shifts. |
| `autoHideDelay` | `number` | `2500` | Milliseconds of stillness before the controls hide during playback. |
| `playbackRates` | `number[]` | `[0.5, 0.75, 1, 1.25, 1.5, 2]` | Speeds offered in the settings menu and stepped through with < and >. |
| `defaultPlaybackRate` | `number` | `1` | Starting speed. |
| `defaultVolume` | `number` | `1` | Starting volume, 0–1. |
| `defaultMuted` | `boolean` | `false` | Start muted (needed for most autoplay). |
| `defaultCaptions` | `boolean` | `false` | Start with subtitles on when a track exists. |
| `loop` | `boolean` |  | Restart at the end. |
| `preload` | `"none" \| "metadata" \| "auto"` | `"metadata"` | How much to fetch before the first play. |
| `videoProps` | `ComponentProps<"video">` |  | Anything else for the underlying <video>: crossOrigin, onEnded, onTimeUpdate… |
| `videoRef` | `Ref<HTMLVideoElement>` |  | The native element, for your own commands. |

### formatTime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `seconds` (required) | `number` |  | 72 → "1:12", 3725 → "1:02:05"; negative values get a leading minus for time remaining. |

## Behavior

- Controls hide after 2.5s of stillness while playing, and never while paused, scrubbing, a menu is open or keyboard focus is inside; the cursor hides with them.
- Subtitles are drawn by the player, not the browser: they rise above the controls when those show, and higher still while the scrubber's time preview is up.
- Dragging the scrubber pauses, shows the frame under the thumb (fastSeek), then resumes on release. Arrow keys on it jump 5s, Page keys 10s, instead of hundredths.
- Touch: a tap shows or hides the controls, a double tap on either side seeks 10s. Mouse: click plays or pauses, double click goes full screen.
- A failed load veils the frame and offers Try again; the waiting spinner is held back 250ms so a quick seek never flashes it.

## Motion

- Play and pause are two quads that morph into two bars over 200ms on the in-out curve, so the button never swaps icons.
- Shortcut feedback is one bezel in the center (or the side you seeked toward): scales in from 0.86 in 160ms, leaves at 1.1 over 280ms. A new action replaces it in place.
- The rail thickens 3px → 5px under the pointer and the thumb grows from half size; controls fade in 150ms and out over 300ms, since hiding is passive.
- Reduced motion keeps opacity changes, drops the morph, scaling and the captions' lift animation.

## Accessibility

- The player is a focusable region named by its title. K or Space play, J/L and arrows seek, up/down change volume, M mute, F full screen, C subtitles, < > speed, 0–9 jump; handled keys don't reach page shortcuts.
- The scrubber and volume are Base UI sliders with spoken values ("12 seconds of 52 seconds"); the settings menu is a Base UI menu with radio items.
- Every icon button has a label and a tooltip with its shortcut; state changes from shortcuts (muted, speed, subtitles) are announced politely.
