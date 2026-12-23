# Progress Bar

Rolling percentage, buffer, stepped segments and a tick that draws on completion.

```bash
npx shadcn@latest add weareparagon/baseford-ui/progress-bar
```

Source: [components/ui/progress-bar.tsx](../components/ui/progress-bar.tsx)

## Usage

```tsx
import { ProgressBar } from "@/components/ui/progress-bar";

<ProgressBar
  value={uploaded}
  max={size}
  label="J-4132_OP20.nc to VMC-04"
  description="2.4 MB of 5.8 MB · about 12s left"
/>

// Size unknown yet
<ProgressBar value={null} aria-label="Querying the archive" />

// Steps
<ProgressBar value={2} max={4} segments={4} label="Isolate energy sources" showValue={false} />
```

## Props

### ProgressBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | Current value. null is indeterminate: a sweep instead of a fill. |
| `min` | `number` | `0` | Start of the range. |
| `max` | `number` | `100` | End of the range. Reaching it swaps the value for a tick. |
| `label` | `ReactNode` |  | Shown above the track and used as its accessible name. Without it, pass aria-label. |
| `description` | `ReactNode` |  | A quieter line under the track for sizes, time left or the error. |
| `showValue` | `boolean` | `true with a label` | The rolling value at the end of the label row. |
| `buffer` | `number` |  | A second, quieter fill for how far ahead something else has got. Same scale as value. |
| `segments` | `number` |  | Split the track into equal steps that fill one after another. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Track height: 3, 4 or 6px. |
| `error` | `boolean` | `false` | The work stopped. Fill, value and description turn the danger color. |
| `paused` | `boolean` | `false` | The work is on hold. The fill and value step back to a quieter color. |
| `format` | `Intl.NumberFormatOptions` |  | Format the displayed value (e.g. bytes as a unit). Defaults to a whole percentage. |
| `locale` | `Intl.LocalesArgument` |  | Locale for the displayed and announced value. |
| `getAriaValueText` | `(formatted: string, value: number \| null) => string` |  | What screen readers hear. By default the formatted value, plus "paused" or "failed". |

## Behavior

- The fill is a full-width bar slid left, not a width or a scale, so its rounded end stays round at 1% and at 99%.
- The value sits in a cell sized for "100%", so rolling digits and the completion tick never nudge the label.
- Segments remember where the value came from and fill one after another in the direction of travel; going back empties them in reverse.
- Values outside min–max are clamped; a non-finite value is treated as indeterminate rather than drawing nonsense.

## Motion

- Determinate changes ease over 480ms (ease-out-quart), so frequent small updates read as one continuous fill rather than steps.
- Digits roll with NumberFlow. At 100% they blur out and a tick springs in and draws its stroke over 320ms.
- Indeterminate: a 40% bar sweeps across every 1.5s on the in-out curve. Segments fill over 360ms, 90ms apart.
- Reduced motion stops the digits rolling and the sweep traveling: the track breathes its opacity over 2.4s instead.

## Accessibility

- Built on the Progress primitive: role="progressbar" with aria-valuenow, min and max, labeled by the visible label.
- aria-valuetext adds "paused" or "failed" so the state isn't carried by color alone; indeterminate bars omit aria-valuenow.
- The visible rolling number is aria-hidden; the announced value comes from the root.
