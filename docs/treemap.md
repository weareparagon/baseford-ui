# Treemap

Squarified tiles in labeled groups that zoom in place, with a breadcrumb back.

```bash
npx shadcn@latest add weareparagon/baseford-ui/treemap
```

Source: [components/ui/treemap.tsx](../components/ui/treemap.tsx)

## Usage

```tsx
import { Treemap } from "@/components/ui/treemap";

<Treemap
  label="All classes"
  data={[
    { label: "Rotables", children: [
      { label: "Hydraulic pumps", value: 4_820_000 },
      { label: "Actuators", value: 3_610_000 },
    ] },
    { label: "Avionics", children: [
      { label: "Mission computers", value: 3_350_000 },
      { label: "Radios", value: 2_120_000 },
    ] },
  ]}
  formatValue={(v) => usd.format(v)}
/>
```

## Props

### Treemap

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `{ label: string; value?: number; children?: TreemapNode[]; className?: string }[]` |  | Groups with children, or plain leaves. One level of grouping. Sorted largest first; zero and negative values are dropped. |
| `label` (required) | `string` |  | Names the chart for screen readers and is the root of the breadcrumb. |
| `height` | `number` | `300` | Plot height in pixels. Width follows the container. |
| `zoom` | `string \| null` |  | The zoomed group's label, or null for the whole tree (controlled). |
| `defaultZoom` | `string \| null` | `null` | The group zoomed on first render (uncontrolled). |
| `onZoomChange` | `(group: string \| null) => void` |  | Called when a group is opened or the breadcrumb goes back. |
| `formatValue` | `(value: number) => string` |  | Tiles, headers, tooltip and table. Defaults to compact numbers in the reader's locale. |
| `loading` | `boolean` | `false` | With no data, a pulsing skeleton; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"Nothing to show"` | Shown when there is nothing with a positive value. |
| `animated` | `boolean` | `true` | Fade the tiles in, largest first, the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatters. |

### squarify

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(values, x, y, w, h)` | `(number[], number, number, number, number) => TreemapRect[]` |  | The layout on its own: one rect per value, area in proportion, as square as each row allows. Values positive and sorted largest first. |

## Behavior

- Each group takes one step of foreground opacity and its name and total sit in a header strip, so groups are told apart by position and label as well as ink; className on a node is for meaning only.
- A tile prints its name once it is 46 by 22px and its value from 38px tall; smaller tiles keep the tooltip, which rides the pointer. A group too small for a header simply drops it.
- A click anywhere in a group, or Enter on one of its tiles, zooms in; the breadcrumb root or Escape goes back. The total on the right always matches what is on screen.
- Tiles stop one pixel short on the right and bottom so the surface shows through as the gap. Resizing re-squarifies; the zoom survives new data as long as the group still exists.

## Motion

- Zooming moves the open group's tiles to their new rects over 300ms in-out while the other groups fade out in 100ms, so the eye follows the tiles it chose.
- First view fades tiles in 12ms apart, largest first, capped at 200ms of stagger. The tooltip position is written to motion values on pointer move, never to React state.
- Reduced motion places tiles at once and keeps a 120ms opacity change.

## Accessibility

- A labeled group with one tab stop. Arrow keys move to the nearest tile in that direction, Home and End jump, Enter or Space zooms into the tile's group, Escape zooms out.
- Each tile is named with its group, name, value and share; the focused tile gets a full-contrast inset border and its tooltip. Zooming is announced through a status region.
- The breadcrumb is a nav with aria-current, and a visually hidden table lists every group, item, value and share.
