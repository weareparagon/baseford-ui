# Toggle Button

Stays on with aria-pressed, and its icon morphs: fills, pins, mutes.

```bash
npx shadcn@latest add weareparagon/baseford-ui/toggle-button
```

Source: [components/ui/toggle-button.tsx](../components/ui/toggle-button.tsx)

## Usage

```tsx
import { ToggleButton, BookmarkGlyph, PinGlyph } from "@/components/ui/toggle-button";

// Icon only: the label names it and becomes the tooltip.
<ToggleButton label="Follow discrepancy" tooltip="Follow" pressed={following} onPressedChange={setFollowing}>
  <BookmarkGlyph />
</ToggleButton>

// With a visible label that never changes.
<ToggleButton variant="secondary">
  <PinGlyph />
  Pin to handover
</ToggleButton>
```

## Props

### ToggleButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pressed / defaultPressed` | `boolean` | `false` | On or off, controlled or not. |
| `onPressedChange` | `(pressed: boolean) => void` |  | Called with the new state. |
| `label` | `string` |  | Makes it an icon-only square: its accessible name and tooltip. Leave it out to show children as the label. |
| `tooltip` | `boolean \| ReactNode` | `true` | Icon-only: true shows the label, text shows something shorter, false hides it. |
| `shortcut` | `string` |  | Keycaps in the tooltip: "⌘ B". |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px. |
| `variant` | `"ghost" \| "secondary"` | `"ghost"` | On shows a wash (ghost) or a stepped-up border and fill (secondary). |
| `children` (required) | `ReactNode` |  | A glyph, or a glyph and a word. |

### BookmarkGlyph · StarGlyph · HeartGlyph · PinGlyph · MuteGlyph

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `—` | `no props` |  | Icons that read the button's state and morph between off and on. Use inside a ToggleButton. |

### ToggleIcon

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `off` (required) | `ReactNode` |  | Icon shown while off. |
| `on` (required) | `ReactNode` |  | Icon shown while on; swapped in place with a pop. |

### useTogglePressed

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `—` | `() => boolean` |  | The surrounding button's state, for drawing a glyph of your own. |

## Behavior

- The label stays the same in both states ("Pin", never "Pinned"): aria-pressed carries the state, and a changing label would be read as a different control.
- Glyphs get the state from context, so the same icon works in an icon-only square or next to a word, and you can write your own with useTogglePressed.
- Mute is pressed when muted: the icon always shows the current state, not the action.
- A count beside the label (likes, stars) sits in tabular figures so the button keeps its width as it changes.

## Motion

- Turning on pops the glyph to about 1.2 and back in 340ms; turning off dips it to 0.86 in 220ms, so on feels like an arrival and off like a release.
- Bookmark fills top-down like a ribbon in 260ms; star and heart fill from the center on a spring with a pixel of overshoot, the star with a 16° twist; the pin swings upright from 40° on the snappy spring; mute retracts its waves and draws a cross stroke by stroke.
- Press scales to 0.93 (icon only) or 0.97. Reduced motion drops the pop, twist, swing and stroke draws for a 120ms fade of the fill.

## Accessibility

- Base UI Toggle: a native button with aria-pressed, toggled by Space or Enter.
- Icon-only toggles take their name from label; the tooltip also opens on keyboard focus and shows the shortcut.
- Every glyph is aria-hidden; the state is never carried by the icon alone.
