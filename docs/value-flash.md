# Value Flash

Live value that washes green or red on each tick, throttled below three flashes a second.

```bash
npx shadcn@latest add weareparagon/baseford-ui/value-flash
```

Source: [components/ui/value-flash.tsx](../components/ui/value-flash.tsx)

## Usage

```tsx
import { ValueFlash } from "@/components/ui/value-flash";

<ValueFlash value={branchLoad} decimals={2} />

// Inlet temperature: falling is good. Keep a quiet arrow for the last tick.
<ValueFlash value={inlet} inverse arrow="last" decimals={1} format={{ style: "unit", unit: "celsius" }} />
```

## Props

### ValueFlash

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | The live value. null shows a dash until the first one arrives. |
| `decimals` | `number` |  | Fixed fraction digits, so ticks never change the width: 2 for most prices, 4 for FX. |
| `currency` | `string` |  | ISO 4217 code, for prices shown with their symbol. |
| `compact` | `boolean` | `false` | Short scale: 48.2K. |
| `format` | `Intl.NumberFormatOptions` |  | Any other Intl option, applied last. |
| `throttle` | `number` | `400` | Minimum ms between shown updates. Clamped to 334 so it never flashes more than three times a second. |
| `inverse` | `boolean` | `false` | For values where down is good: a fall washes green. |
| `arrow` | `"flash" \| "last" \| "none"` | `"flash"` | The arrow comes and goes with the wash, stays quietly on the last direction, or is left out. |
| `stale` | `boolean` | `false` | The feed stopped or fell behind: dims, stops flashing and rolling, keeps the last value. |
| `size` | `"sm" \| "md"` | `"md"` | 12.5px or 13px text. |
| `locale` | `string` |  | BCP 47 tag. Defaults to the reader's locale. |

### useThrottledValue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number \| null` |  | The raw feed. |
| `interval` | `number` | `400` | Minimum ms between updates. Returns { value, direction, tick }, always landing on the latest value. |

## Behavior

- Updates faster than the throttle are coalesced: the first shows at once, the rest collapse into one trailing update with the latest value, so nothing is dropped and nothing strobes.
- A tick during a flash restarts it from where it is in the new direction's color; there is never a second wash stacked on the first.
- The arrow has a reserved slot and the digits are tabular with fixed decimals, so a tick never moves the column.
- Stale keeps the last value readable at the tertiary step instead of blanking it, and flashes nothing until the feed returns.

## Motion

- The wash holds its tint for the first 40% of 1.1s and eases back; digits roll in 380ms, shorter than the gap between updates, so the number is readable between ticks.
- The arrow rises 3px into place (or drops, for a fall) in the first 150ms, then fades with the wash.
- Reduced motion swaps digits in place and drops the arrow's travel; the color and the arrow still arrive.

## Accessibility

- The value reads as one formatted number, followed by rising, falling or delayed, so direction never depends on color.
- It is not a live region: a price that changes every second would drown a screen reader. Announce significant moves separately.
- The throttle's floor keeps flashing under three times a second, the WCAG 2.3.1 threshold.
