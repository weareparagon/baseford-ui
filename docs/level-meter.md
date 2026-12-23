# Level Meter

Battery, signal, tank and bar glyphs that step, warn and say why in words.

```bash
npx shadcn@latest add weareparagon/baseford-ui/level-meter
```

Source: [components/ui/level-meter.tsx](../components/ui/level-meter.tsx)

## Usage

```tsx
import { LevelMeter } from "@/components/ui/level-meter";

<LevelMeter kind="battery" value={41} label="HH-07 battery" showValue />
<LevelMeter kind="signal" value={75} label="HH-07 signal" />
```

## Props

### LevelMeter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | The reading, from 0 to max. null when the unit has not reported. |
| `kind` | `"battery" \| "signal" \| "tank" \| "bars"` | `"battery"` | A battery, ascending signal bars, a tank that fills from the bottom, or plain bars. |
| `max` | `number` | `100` | The value that reads as full. |
| `segments` | `number` |  | Discrete steps. Signal defaults to 4 and bars to 5; battery and tank fill continuously unless set. |
| `low` | `number` | `20` | Percent at or below which it reads low. |
| `critical` | `number` | `10` | Percent at or below which it reads critical. |
| `condition` | `"charging" \| "charge-fault" \| "no-signal" \| "unknown"` |  | Overrides the plain reading with its own mark and words. |
| `showValue` | `boolean` | `false` | Show the percentage beside the drawing, in a fixed-width cell. |
| `label` | `string` |  | The accessible name. Defaults by kind: Battery, Signal, Fuel, Level. Name the unit when there are several. |
| `size` | `"sm" \| "md"` | `"md"` | sm is 10px tall for dense rows; md is 12px (16px for the tank). |

### getLevel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ value, max?, low?, critical?, condition? }` |  | Returns { ratio, percent, band, known, text }: the same rules and the sentence a screen reader hears, for when the reading drives something else. |

## Behavior

- Any reading above zero lights at least one segment, so a weak signal never looks the same as none.
- Low, critical, charging, charging fault, no signal and not reported each have their own mark beside the drawing. The mark has a fixed slot, so a column of meters stays aligned whether or not one is warning.
- No signal and not reported empty the drawing and dash its outline; with showValue the figure becomes dashes instead of 0%.
- It is inline and sized to sit on a text line, in a table cell or a header.

## Motion

- Segments light upward in order and go dark from the top down, 75ms each, staggered so the whole sweep finishes within 150ms however many there are.
- A continuous fill scales from its empty edge over 150ms ease-out, the tone shifts over 150ms, and the percentage rolls with NumberFlow.
- Reduced motion drops the stagger and the fill transition; the new level simply appears.

## Accessibility

- A meter with a value text in words: "12%, low", "88%, charging fault", "no signal". The drawing itself is hidden from assistive tech.
- Warnings never rest on color: each band and condition adds a distinct mark, and unknown changes the outline.
- Not focusable; put it inside whatever row or control it describes.
