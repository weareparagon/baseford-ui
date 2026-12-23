# Comparison Table

Compares two to five options with a baseline, deltas, best marks and a differences-only view.

```bash
npx shadcn@latest add weareparagon/baseford-ui/comparison-table
```

Source: [components/ui/comparison-table.tsx](../components/ui/comparison-table.tsx)

## Usage

```tsx
import { ComparisonTable } from "@/components/ui/comparison-table";

<ComparisonTable
  caption="Vendor quotes for RFQ-0412"
  options={[
    { id: "a", name: "Halvorsen Aero", detail: "Quote Q-88104" },
    { id: "b", name: "Calder GSE", detail: "Quote 5521-B" },
  ]}
  sections={[
    {
      id: "commercial",
      label: "Commercial",
      rows: [
        { id: "price", label: "Unit price", values: { a: 184500, b: 171900 }, format: usd, better: "lower" },
        { id: "terms", label: "Payment terms", values: { a: "Net 30", b: "Net 30" } },
      ],
    },
  ]}
  defaultBaseline="a"
  renderAction={(option) => <Button onClick={() => award(option.id)}>Award</Button>}
/>
```

## Props

### ComparisonTable

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `ComparisonOption[]` |  | Two to five things being compared: { id, name, detail? }. |
| `sections` (required) | `ComparisonSection[]` |  | Attribute rows in labelled sections. |
| `caption` (required) | `string` |  | Names the table for assistive tech. The baseline is appended. |
| `renderAction` | `(option: ComparisonOption) => ReactNode` |  | The key action under each option's name in the sticky header. |
| `differencesOnly` | `boolean` |  | Controlled: fold away rows where every option has the same value. |
| `defaultDifferencesOnly` | `boolean` | `false` | Initial state of the toggle. |
| `onDifferencesOnlyChange` | `(on: boolean) => void` |  | Called when the toggle changes. |
| `baseline` | `string \| null` |  | Controlled id of the option the others are measured against. |
| `defaultBaseline` | `string \| null` | `null` | Initial baseline. |
| `onBaselineChange` | `(id: string \| null) => void` |  | Called when a header's pin is pressed. |
| `pinnable` | `boolean` | `true` | Show the pin in each header so people can choose the baseline. |
| `layout` | `"auto" \| "table" \| "stacked"` | `"auto"` | Auto stacks to one option at a time when the container is narrower than stackBelow. |
| `stackBelow` | `number` | `520` | Container width in pixels below which auto stacks. |
| `active` | `string` |  | Controlled id of the option on screen in the stacked layout. |
| `defaultActive` | `string` |  | Initial stacked option. Defaults to the first. |
| `onActiveChange` | `(id: string) => void` |  | Called when the switcher changes. |
| `labelWidth` | `number` | `172` | Pixel width of the pinned attribute column. |
| `columnWidth` | `number` | `168` | Minimum width of an option column before the table scrolls sideways. |

### ComparisonRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable id. |
| `label` (required) | `string` |  | The attribute's name, the row header. |
| `hint` | `string` |  | A longer explanation, shown as the label's title. |
| `values` (required) | `Record<string, string \| number \| boolean \| null>` |  | Option id → value. Booleans read Yes or No; empty reads as a dash. |
| `format` | `(value: number) => string` |  | Formats numbers and the size of deltas. |
| `render` | `(value, option) => ReactNode` |  | Draw the cell yourself. The raw value still drives identical rows, best and deltas. |
| `better` | `"lower" \| "higher"` |  | Which direction wins: marks the best value and colors deltas. |
| `best` | `string[]` |  | Mark these option ids as best regardless of the numbers. |
| `delta` | `boolean` | `true` | Set false to leave deltas off a numeric row. |

### isIdenticalRow / bestInRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(row, options)` | `boolean / string[]` |  | The two rules on their own, for summaries or exports. |

## Behavior

- The baseline moves to the first column and, when at least two and a half columns fit, stays pinned beside the attribute names. Numeric cells in other columns show their difference from it; equal values say so.
- Differences only folds rows whose values match across every option, including options off screen in the stacked layout. Each section says how many it hid and a section with nothing left folds too.
- Best is the extreme in the row's better direction; ties are all marked and a row where everything is equal marks nothing.
- Wide sets scroll sideways with the attribute column pinned and snap to column starts on touch. Below stackBelow the table shows one option with a switcher; it is still a table with row and column headers.

## Motion

- Identical rows fold with a grid-row transition from 1fr to 0fr plus opacity, 200ms on the in-out quart curve, all cells of a row in step, so the remaining rows close up instead of jumping.
- In the stacked layout one pill slides between the switcher's options on the snappy spring.
- Reduced motion: rows fold at once and the pill jumps.

## Accessibility

- A real table: option names are column headers, attributes are row headers, sections are tbody groups with a rowgroup header. Folded rows are inert and hidden from assistive tech.
- Deltas carry a triangle and a sign as well as color, and read as “12,600 less than Halvorsen Aero, better”. Best cells add the words “Best value”.
- The toggle is a switch with a visible label; the hidden-row count is a polite live region. Pins are toggle buttons with aria-pressed.
- The stacked switcher is a radio group: one tab stop, arrow keys move and select.
