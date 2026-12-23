# Delta Badge

Signed change with one arrow that turns, tinted by whether the change is good.

```bash
npx shadcn@latest add weareparagon/baseford-ui/delta-badge
```

Source: [components/ui/delta-badge.tsx](../components/ui/delta-badge.tsx)

## Usage

```tsx
import { DeltaBadge } from "@/components/ui/delta-badge";

<DeltaBadge value={6.1} />

// Scrap rate falling is good news.
<DeltaBadge value={-0.8} inverse />
```

## Props

### DeltaBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | The change, in percentage points by default. null, NaN or Infinity shows emptyLabel. |
| `unit` | `"percent" \| "number"` | `"percent"` | percent shows 12.4 as +12.4%; number shows the raw change (+1,240, or money via format). |
| `decimals` | `number` | `1` | Fraction digits, and the precision below which the change counts as flat. |
| `format` | `Intl.NumberFormatOptions` |  | Extra Intl options, e.g. { style: "currency", currency: "USD" } with unit="number". |
| `inverse` | `boolean` | `false` | For latency, churn or cost: a fall is good and turns green, a rise turns red. |
| `variant` | `"soft" \| "plain"` | `"soft"` | Tinted pill, or colored text only for tables and sentences. |
| `size` | `"sm" \| "md"` | `"md"` | 18px or 22px tall. |
| `emptyLabel` | `string` | `"–"` | Shown when there is nothing to compare against. |
| `locale` | `string` |  | BCP 47 tag. Defaults to the reader's locale. |

### getDelta

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value, { decimals, inverse }` | `(number \| null, options) => { trend, tone }` |  | The same judgment without the badge: up, down, flat or none, and good, bad or neutral. |

## Behavior

- Flat is decided on the rounded number: +0.04% shows 0.0% in neutral gray, never a green zero.
- The sign is a true minus (−), drawn outside Intl, while the percent sign and decimal mark follow the locale (12,4 % in French).
- No prior period, or a prior value of zero, has no meaningful percentage; pass null or Infinity and it shows a dash instead of +∞%.

## Motion

- One arrow rotates between ↗ −45°, → 0° and ↘ 45° on the snappy spring (520/38), so a flip reads as the same arrow changing its mind.
- Digits roll 550ms on the expo ease-out; the tint crossfades over 300ms.
- Reduced motion sets the arrow and the digits instantly; the color still changes.

## Accessibility

- The visible sign, arrow and digits are hidden from screen readers, which hear one phrase instead: Up 12.4%, Down 0.8%, No change, or No comparison.
- Direction is carried by the sign and the arrow as well as the color, so it survives color blindness and forced colors.
- It isn't focusable or live; put the context (vs last month) in the text around it.
