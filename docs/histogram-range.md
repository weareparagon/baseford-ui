# Histogram Range

Price filter whose bars light up exactly between the thumbs as they move.

```bash
npx shadcn@latest add weareparagon/baseford-ui/histogram-range
```

Source: [components/ui/histogram-range.tsx](../components/ui/histogram-range.tsx)

## Usage

```tsx
import { HistogramRange, countInRange } from "@/components/ui/histogram-range";

const [range, setRange] = useState<[number, number]>([80, 420]);

<HistogramRange data={closeTimes} min={20} max={600} step={5} value={range} onValueChange={setRange} openEnded format={{ style: "unit", unit: "minute" }} />
<Button>Show {countInRange({ data: closeTimes, min: 20, max: 600 }, range)} work orders</Button>
```

## Props

### HistogramRange

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `number[]` |  | Raw values (every listing's price), binned for you. |
| `counts` | `number[]` |  | Or counts you binned on the server, spread evenly across min–max. |
| `min` (required) | `number` |  | Left edge of the bars and the slider. |
| `max` (required) | `number` |  | Right edge. Values above it land in the last bar. |
| `step` | `number` | `1` | Granularity for the thumbs and the fields. The two ends always stay a step apart. |
| `bins` | `number` | `40` | Number of bars when binning raw data. |
| `value` | `[number, number]` |  | Controlled range. |
| `defaultValue` | `[number, number]` | `[min, max]` | Uncontrolled starting range. |
| `onValueChange` | `(value: [number, number]) => void` |  | Fires continuously while dragging, on arrow keys, and when a field commits. |
| `onValueCommitted` | `(value: [number, number]) => void` |  | Fires on release, key press or field commit: when to refetch results. |
| `label` | `ReactNode` | `"Price range"` | Names the group. |
| `description` | `ReactNode` |  | One line under the label, such as what the price includes. |
| `format` | `Intl.NumberFormatOptions` | `whole US dollars` | Formats the fields and the spoken thumb values. |
| `locale` | `Intl.LocalesArgument` |  | Locale for formatting. Defaults to the runtime locale. |
| `openEnded` | `boolean` | `false` | The top means "and above": the max field says "and up" and is spoken as "or more". |
| `thumbLabels` | `[string, string]` | `["Minimum price", "Maximum price"]` | Accessible names for the two thumbs, for ranges that aren't prices. |
| `disabled` | `boolean` | `false` | Dims the group and ignores input. |
| `loading` | `boolean` | `false` | Keeps the bars in place and pulses them softly while new counts load. |

### countInRange

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `source` (required) | `{ data?: number[]; counts?: number[]; min: number; max: number }` |  | Exact for raw data; prorates partial bars for counts. |
| `range` (required) | `[number, number]` |  | Returns how many values fall inside, for a live Show 412 stays button. |

### binValues

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data, min, max, bins` (required) | `number[], number, number, number` |  | The binning the component uses, for building counts on the server. |

## Behavior

- A second, lit copy of the bars is clipped to the selected range, so the change from lit to dim happens exactly under each thumb, cutting through a bar when the thumb sits mid-bar.
- Typing waits for Enter or blur, then formats, clamps and moves the thumb; arrow keys in a field apply at once. Typing a minimum above the maximum stops one step below it instead of swapping.
- Clearing a field puts its last value back. The thumbs can't cross, and a press on the track or along the foot of the bars moves the nearest thumb.
- The track sits right under the bars, so they read as one chart with its own axis.

## Motion

- Thumbs, the fill and the lit bars glide together over 200ms (in-out-quart) when a typed value moves them; drags and arrow keys stay 1:1 with no easing.
- The thumb you hold grows to 1.15× and hover lifts it to 1.08×, 150ms. Bar heights ease over 300ms when new counts arrive.
- Reduced motion drops the glide and the scaling; the lit range and values update instantly.

## Accessibility

- A labeled group containing a Base UI range slider with two thumbs, Minimum price and Maximum price, each spoken with its formatted value ("$600 or more" when open-ended).
- The two fields are Base UI number fields with visible labels; Up and Down step them, Shift steps ten.
- The bars are decorative (aria-hidden); the counts that matter belong in your results button, as in the demo. aria-busy marks the group while loading.
