# Funnel Chart

Pipeline stages with counts, share of the first and conversion in every gap.

```bash
npx shadcn@latest add weareparagon/baseford-ui/funnel-chart
```

Source: [components/ui/funnel-chart.tsx](../components/ui/funnel-chart.tsx)

## Usage

```tsx
import { FunnelChart } from "@/components/ui/funnel-chart";

<FunnelChart
  label="Building permit applications by stage, Q3"
  data={[
    { label: "Received", value: 2418 },
    { label: "Intake complete", value: 2196 },
    { label: "Plan review", value: 1307 },
    { label: "Approved", value: 1122 },
    { label: "Issued", value: 1048 },
  ]}
  selected={stage}
  onStageClick={(_, i) => setStage(i)}
/>
```

## Props

### FunnelChart

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `{ label: string; value: number }[]` |  | The stages in order, first to last. |
| `label` (required) | `string` |  | Names the list for screen readers and captions the data table. |
| `align` | `"center" \| "left"` | `"center"` | The classic centered funnel, or left-aligned bars whose lengths compare more easily. |
| `barHeight` | `number` | `24` | Bar thickness in pixels. |
| `formatValue` | `(value: number) => string` |  | Counts. Defaults to grouped integers in the reader's locale. |
| `flagLargestDrop` | `boolean` | `true` | Mark the step with the lowest conversion in the warning tone, with an icon and the words. |
| `onStageClick` | `(stage: FunnelStep, index: number) => void` |  | Stages become buttons, for filtering the page to one stage. |
| `selected` | `number \| null` | `null` | The index of the stage that is filtering; it stays lit and is exposed as pressed. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed. |
| `emptyLabel` | `string` | `"Nothing in the pipeline yet"` | Shown when data is empty. |
| `animated` | `boolean` | `true` | Grow the bars, top to bottom, the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatters. |

### computeFunnel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(data)` | `(FunnelStage[]) => FunnelStep[]` |  | Share of the first stage, step conversion, count lost and the largest drop for each stage. |

## Behavior

- Bar length is the stage's count on one linear scale, full width for the largest stage; nothing is tapered for looks. Count and share sit in aligned columns at the right, so no tooltip is needed.
- Each gap shows the conversion from the stage above, the count lost, and a wedge joining the two bars. The step with the lowest conversion is flagged with a warning tone, an icon and the words; a two-stage funnel flags nothing.
- On a narrow container the stage name and figures move above a full-width bar, the wedge is dropped and the loss joins the conversion on one line.
- A stage that is larger than the one before it is drawn honestly wider and its conversion reads above 100%.

## Motion

- First view grows each bar from its anchor (center or left), 300ms on the expo ease-out and 40ms apart, with the gap figures fading in behind them.
- Hover and focus dim the other stages and deepen the wedge above the active one in 150ms; a clickable stage presses in slightly.
- Reduced motion draws the bars at full length at once.

## Accessibility

- An ordered list with one tab stop; arrow keys move between stages, Home and End jump, and Enter or Space activates a stage when onStageClick is set.
- Each stage is an image, or a button with aria-pressed, named with its count, share of the first stage, step conversion and whether it is the largest drop.
- A visually hidden table repeats stage, count, share and step conversion.
