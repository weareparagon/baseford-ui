# Segmented Control

One pill that springs between segments, with radio semantics and arrow keys.

```bash
npx shadcn@latest add weareparagon/baseford-ui/segmented-control
```

Source: [components/ui/segmented-control.tsx](../components/ui/segmented-control.tsx)

## Usage

```tsx
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";

<SegmentedControl aria-label="View" defaultValue="board">
  <SegmentedControlItem value="list" icon={<Menu />}>List</SegmentedControlItem>
  <SegmentedControlItem value="board" icon={<Board />}>By row</SegmentedControlItem>
</SegmentedControl>

// Equal widths, full width
<SegmentedControl aria-label="Range" fill value={range} onValueChange={setRange}>
  <SegmentedControlItem value="24h">24h</SegmentedControlItem>
  <SegmentedControlItem value="7d">7d</SegmentedControlItem>
</SegmentedControl>
```

## Props

### SegmentedControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | Controlled selected segment. |
| `defaultValue` | `string` |  | Uncontrolled initial segment. |
| `onValueChange` | `(value: string) => void` |  | Called when the selection changes, by pointer or arrow key. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `fill` | `boolean` | `false` | Stretch to the container with equal-width segments; otherwise each segment fits its content. |
| `disabled` | `boolean` | `false` | Disables every segment: dimmed to 50%, no hover or press. |
| `name` | `string` |  | Form field name, submitted with the selected value. |

### SegmentedControlItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The value this segment selects. |
| `icon` | `ReactNode` |  | Icon before the label, drawn at 14px with a 6px gap (4px at sm). |
| `children` | `ReactNode` |  | The label. Truncates when space runs out. Omit it and pass aria-label for an icon-only segment. |
| `disabled` | `boolean` | `false` | Dims the segment and skips it during arrow navigation. |

## Behavior

- The selected pill is a single element shared across segments, so a change reads as one thing moving, never two things fading.
- Fit mode sizes segments to their labels; fill mode splits the width evenly, which suits short, comparable options like ranges.
- Labels truncate before the control overflows; in fit mode the control never grows past its container.

## Motion

- The pill moves with a layoutId animation on the snappy spring (520/38), about 200ms end to end, and interrupts cleanly mid-flight.
- The label and icon press to 0.96 in 100ms while the pill stays still; disabled and read-only segments do not press. Text color steps over 150ms. The pill's corner radius is corrected while it stretches between segments of different widths.
- Reduced motion moves the pill instantly and drops the press.

## Accessibility

- role=radiogroup with role=radio segments rendered as native buttons; one tab stop, arrow keys move and select.
- Label the control with aria-label or aria-labelledby. Icon-only segments need their own aria-label.
- The focus ring sits 1px outside the pill so it stays visible on the selected segment.
