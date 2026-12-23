# Usage Meter

Quota bar split by category that warns near the limit and shows overage honestly.

```bash
npx shadcn@latest add weareparagon/baseford-ui/usage-meter
```

Source: [components/ui/usage-meter.tsx](../components/ui/usage-meter.tsx)

## Usage

```tsx
import { UsageMeter } from "@/components/ui/usage-meter";

<UsageMeter
  label="Row F power"
  max={240}
  unit="kW"
  segments={[
    { label: "Compute", value: 96 },
    { label: "Storage", value: 54 },
    { label: "GPU", value: 24 },
  ]}
  action={<Button size="sm">Request capacity</Button>}
/>

<UsageMeter label="Rack positions" max={20} value={18} size="sm" decimals={0} />
```

## Props

### UsageMeter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is being used. Also the meter's accessible name. |
| `max` (required) | `number` |  | The quota. |
| `value` | `number` |  | Total used, when there are no categories. |
| `segments` | `{ label: string; value: number }[]` |  | Used, by category, drawn in order. The total is their sum. |
| `unit` | `string` |  | Short unit after the numbers: GB, seats, credits. |
| `decimals` | `number` | `1` | Maximum fraction digits. |
| `warnAt` | `number` | `0.8` | Share of the quota at which it turns to the warning state. |
| `size` | `"sm" \| "md"` | `"md"` | sm is a 4px bar with the header only, for sidebars and table cells. |
| `legend` | `boolean` |  | Category legend. On by default with more than one segment (md only). |
| `loading` | `boolean` | `false` | First load: a skeleton in the same shape, aria-busy. |
| `action` | `ReactNode` |  | Shown beside the status once it warns or goes over. |
| `locale` | `string` |  | BCP 47 tag for the numbers. |

### getUsage

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `{ value, segments, max, warnAt }` | `object` |  | Returns { used, ratio, state, remaining, over } without rendering, e.g. to gate an upload. |

## Behavior

- Over the limit the scale stretches to the total, a seam marks where the quota ends and the part beyond it is hatched in danger, so 10.8 of 10 GB never looks like a full bar.
- A single-value meter fills in the semantic color (warning from 80%, danger over); a segmented one keeps its category colors and lets the numbers and status line carry the state.
- The status line has a fixed height, so turning into “Almost full” with an Upgrade button doesn't push the page.
- Hovering a segment or a legend entry dims the others to find one category in the bar.

## Motion

- On first paint the fill wipes in from the left over 900ms on the expo ease-out (clip-path, no layout).
- Changes glide each segment's position and width over 600ms on the in-out quart, since they are moving while on screen; the used total rolls in 600ms.
- Reduced motion drops the wipe, the glide and the roll: the new state is drawn at once.

## Accessibility

- Built on the Meter primitive: role meter, named by the label, with aria-valuetext such as “9 of 10 GB used, 90%, almost full”.
- The status line is a polite status region, so crossing into warning or overage is announced once.
- State is carried by words and icons as well as color; the legend lists every category's value in text.
