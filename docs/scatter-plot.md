# Scatter Plot

Points by shape and size with a trend line, nearest-point hover and drag to zoom.

```bash
npx shadcn@latest add weareparagon/baseford-ui/scatter-plot
```

Source: [components/ui/scatter-plot.tsx](../components/ui/scatter-plot.tsx)

## Usage

```tsx
import { ScatterPlot } from "@/components/ui/scatter-plot";

<ScatterPlot
  label="Maintenance man-hours against flight hours, by tail"
  data={tails}
  xKey="flightHours"
  yKey="manHours"
  categoryKey="fleet"
  sizeKey="sorties"
  nameKey="tail"
  xLabel="Flight hours"
  yLabel="Maintenance man-hours"
  sizeLabel="Sorties"
  trend
/>
```

## Props

### ScatterPlot

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `T[]` |  | One object per point. Rows without a finite x and y are skipped. |
| `xKey` (required) | `keyof T` |  | The numeric field on the x axis. |
| `yKey` (required) | `keyof T` |  | The numeric field on the y axis. |
| `label` (required) | `string` |  | Names the chart for screen readers. |
| `categoryKey` | `keyof T` |  | A field that groups points. Each group gets its own marker shape. |
| `categories` | `{ key: string; label: string; className?: string }[]` |  | Order, labels and inks for the groups. Defaults to the values found in the data. |
| `sizeKey` | `keyof T` |  | A numeric field drawn as marker area. |
| `sizeRange` | `[number, number]` | `[2.5, 8]` | Smallest and largest marker radius in pixels. |
| `nameKey` | `keyof T` |  | A field that names a point in the tooltip: a tail number, a part, a case. |
| `xLabel` | `string` |  | X axis title, also the row label in the tooltip. |
| `yLabel` | `string` |  | Y axis title, also the row label in the tooltip. |
| `sizeLabel` | `string` |  | Names the size field in the tooltip. |
| `formatX` | `(value: number) => string` |  | Formats x ticks and values. |
| `formatY` | `(value: number) => string` |  | Formats y ticks and values. |
| `formatSize` | `(value: number) => string` |  | Formats the size value in the tooltip. |
| `trend` | `boolean` | `false` | Draw the least-squares line through the visible groups and print r². |
| `zoomable` | `boolean` | `true` | Drag a rectangle to zoom into it. Double-click, Escape or the reset button zooms back out. |
| `domain` | `{ x: [number, number]; y: [number, number] } \| null` |  | The zoomed range (controlled). Null shows everything. |
| `defaultDomain` | `ScatterDomain \| null` | `null` | The range at first (uncontrolled). |
| `onDomainChange` | `(domain: ScatterDomain \| null) => void` |  | Called when a zoom is made or reset. |
| `hidden` | `string[]` |  | Category keys hidden by the legend (controlled). |
| `defaultHidden` | `string[]` | `[]` | Categories hidden at first (uncontrolled). |
| `onHiddenChange` | `(hidden: string[]) => void` |  | Called when the legend shows or hides a category. |
| `height` | `number` | `240` | Plot height in pixels. |
| `loading` | `boolean` | `false` | With no data, a placeholder; with data, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"No data to plot"` | Shown inside the plot when data is empty. |
| `animated` | `boolean` | `true` | Fade the points in and draw the trend line the first time the chart scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatters. |

### leastSquares

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(points)` | `({ x: number; y: number }[]) => { slope, intercept, r2 } \| null` |  | The ordinary least-squares fit the trend line draws, for printing the same figures elsewhere. |

## Behavior

- Hover finds the nearest point within 28px through a coarse grid, looking only at the pointer's cell and its neighbours, so thousands of points cost the same as dozens.
- Each category is one path, not one element per point. Points far outside a zoomed view are skipped and those on the edge are clipped.
- A drag under 8px either way is treated as a slip, not a zoom. On touch the page keeps scrolling: a tap picks the nearest point and the reset button zooms back out.
- Hiding a category removes it from the trend line and r² as well as the plot.

## Motion

- First view fades the points in over 300ms, then the trend line draws along its length in 400ms on the expo ease-out.
- A zoom starts the points layer where the brushed region was and grows it to fill the plot in 220ms, so the eye keeps the cluster it picked. Past 8× it jumps rather than balloon the markers.
- The focus ring and its hairlines to both axes follow the pointer on the follow spring and jump for the keyboard. Reduced motion zooms at once and keeps only short fades.

## Accessibility

- The plot is one tab stop with the slider role; its value text reads the point's name, category, x, y and size.
- Left and Right walk the points in x order, Up and Down walk them in y order, Home and End jump. Plus zooms in around the point in focus, minus or 0 zooms out, Escape dismisses the readout, then the zoom.
- Categories differ by marker shape first and ink second. Legend keys are toggle buttons, and the points ship as a visually hidden table.
