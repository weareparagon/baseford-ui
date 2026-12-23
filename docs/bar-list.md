# Bar List

A ranked list whose rows carry their own bar, re-rank in place and filter on press.

```bash
npx shadcn@latest add weareparagon/baseford-ui/bar-list
```

Source: [components/ui/bar-list.tsx](../components/ui/bar-list.tsx)

## Usage

```tsx
import { BarList } from "@/components/ui/bar-list";

<BarList
  label="Downtime minutes by cause, week 43"
  items={[
    { key: "die", label: "Die change", hint: "Press 2", value: 412 },
    { key: "jam", label: "Feeder jam", hint: "Press 1", value: 286 },
    { key: "weld", label: "Weld tip dress", hint: "Weld A", value: 204 },
  ]}
  nameHeading="Cause"
  valueHeading="Minutes"
  limit={5}
  share
  selected={cause}
  onSelectedChange={setCause}
/>
```

## Props

### BarList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `{ key: string; label: string; value: number; hint?: string; icon?: ReactNode; href?: string }[]` |  | The rows. key keeps a row's identity while it changes rank; href makes it a link. |
| `label` (required) | `string` |  | Names the list for screen readers. |
| `nameHeading` | `string` |  | Heading above the labels, e.g. "Cause". |
| `valueHeading` | `string` |  | Heading above the values, e.g. "Minutes". |
| `sort` | `"desc" \| "asc" \| "none"` | `"desc"` | Rank by value, or keep the order given. |
| `limit` | `number` |  | Rows shown before the rest fold behind a Show all button. |
| `share` | `boolean` | `false` | Print each row's share of the total beside its value. |
| `formatValue` | `(value: number) => string` |  | Formats values. Defaults to the reader's locale with one decimal at most. |
| `tone` | `string` |  | Text-color class for the bars, e.g. "text-danger". Defaults to the foreground. |
| `selected` | `string \| null` |  | The selected row's key (controlled). Rows become toggle buttons. |
| `defaultSelected` | `string \| null` | `null` | The row selected at first (uncontrolled). |
| `onSelectedChange` | `(key: string \| null, item: BarListItem \| null) => void` |  | Called when a row is pressed. Pressing the selected row clears it. |
| `selectable` | `boolean` |  | Turns selection on without the props above. |
| `loading` | `boolean` | `false` | With no items, skeleton rows; with items, the last result dimmed while it refreshes. |
| `emptyLabel` | `string` | `"Nothing to rank yet"` | Shown in place of the rows when items is empty. |
| `animated` | `boolean` | `true` | Grow the bars from the left the first time the list scrolls into view. |
| `locale` | `string` |  | BCP 47 tag for the default formatters. |

## Behavior

- A long name truncates only after its hint has given up all of its room, and the value column is as wide as the widest value so every number shares a right edge.
- A selected row never hides behind the fold: collapsed, it takes the last visible place. The check has a reserved slot, so selecting moves nothing.
- Bars are lengths, so a negative value keeps its number and draws no bar; any value above zero leaves at least a 3px sliver.
- The Show all button holds both of its labels in one cell and never changes width. Refreshing keeps the last rows at half opacity.

## Motion

- First view grows each bar from the left, 350ms on the expo ease-out; new values move the bars with the same curve.
- When the ranking changes, rows spring to their new places on the soft spring instead of swapping text, so the eye can follow which cause overtook which.
- Selecting pops the check in on the pop spring and steps the other rows back over 150ms; rows press to 0.99.
- Reduced motion re-ranks and resizes at once and keeps the short fades.

## Accessibility

- An ordered list named by label. Rows are plain items, links with href, or toggle buttons with aria-pressed when selectable.
- Tab reaches every interactive row; Up, Down, Home and End walk them faster. The fold button carries aria-expanded and controls the list.
- The bar is hidden from assistive tech: the value and share are text. Rows are 32px tall with a 44px touch target.
