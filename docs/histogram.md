# Histogram

Bins raw readings against spec limits, with a normal fit and capability figures.

```bash
npx shadcn@latest add weareparagon/baseford-ui/histogram
```

Source: [components/ui/histogram.tsx](../components/ui/histogram.tsx)

## Usage

```tsx
import { Histogram } from "@/components/ui/histogram";

<Histogram
  label="Flange bolt torque, station 4"
  data={torque}
  lsl={22.5}
  usl={25.5}
  target={24}
  unit="N·m"
  fit
/>
```

## Props

### Histogram

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `number[]` |  | Raw readings, in any order. Non-finite values are ignored. |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `bins` | `number \| "fd" \| "sturges"` | `"fd"` | A bin count, or the rule that picks one. Freedman–Diaconis resists outliers; Sturges suits small samples. |
| `lsl` | `number` |  | Lower spec limit. Bars wholly below it are marked. |
| `usl` | `number` |  | Upper spec limit. Bars wholly above it are marked. |
| `target` | `number` |  | The nominal value, drawn as a solid line. |
| `unit` | `string` |  | Printed after measurements: "N·m", "mm". |
| `height` | `number` | `200` | Plot height in pixels. |
| `fit` | `boolean` | `false` | Overlay the normal curve with the sample's mean and standard deviation. |
| `summary` | `boolean` | `true` | The row of figures under the plot: count, mean, standard deviation, Cpk, out of spec. |
| `formatValue` | `(value: number) => string` |  | Formats measurements. Defaults to as many decimals as the bin width needs. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No measurements yet"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Grow the bars from the baseline the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatter. |

### computeHistogram

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(values, options?)` | `(number[], { bins?, lsl?, usl? }) => HistogramStats` |  | The binning and statistics on their own: bins, bin width, n, min, max, mean, sigma, below, above, cp and cpk. |

## Behavior

- Bin edges snap to round numbers and line up with the spec limits, so no bar straddles a limit and a bar is either in spec or out of it.
- A reading exactly on the upper limit counts as in spec. Out-of-spec counts come from the raw values, not the bins.
- The x range always covers both limits and the target, with a bin of air beyond each limit so its line never sits on the frame.
- Limit labels sit outside the spec window and drop their numbers on a narrow plot before they can collide. When half the readings are identical the bin rule falls back to Sturges; past 60 bins the width is widened.

## Motion

- First view grows the bars from the baseline as one group, 350ms on the expo ease-out, while the fitted curve draws along its length in 400ms.
- New data springs each bar, gridline and tick to its place on the soft spring; the tooltip follows the pointer on the follow spring and jumps for the keyboard.
- Reduced motion swaps the grow for a 150ms fade and lands every later change at once.

## Accessibility

- The plot is one tab stop with the slider role; its value text reads the focused bin's range, count, share and whether it is out of spec.
- Focus starts on the tallest bar. Left and Right move a bin, Home and End jump, Escape dismisses the readout.
- Out-of-spec bars carry a hatch as well as the danger tone, and the summary repeats the count in words. The distribution also ships as a visually hidden table.
