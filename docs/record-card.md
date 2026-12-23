# Record Card

One asset, case or work order as a card: copyable ID, status, aligned fields, one link.

```bash
npx shadcn@latest add weareparagon/baseford-ui/record-card
```

Source: [components/ui/record-card.tsx](../components/ui/record-card.tsx)

## Usage

```tsx
import {
  RecordCard, RecordCardHeader, RecordCardStatus,
  RecordCardFields, RecordCardField, RecordCardFooter,
} from "@/components/ui/record-card";

<RecordCard href="/work-orders/WO-48213" density="compact">
  <RecordCardHeader
    identifier="WO-48213"
    title="Replace no. 2 hydraulic pump"
    status={<RecordCardStatus tone="warning" label="Awaiting parts" />}
  />
  <RecordCardFields>
    <RecordCardField label="Tail" mono>N417BF</RecordCardField>
    <RecordCardField label="Location">Hangar 2 · Bay 4</RecordCardField>
  </RecordCardFields>
  <RecordCardFooter assignee={{ name: "R. Okafor" }} due="12 May" overdue />
</RecordCard>
```

## Props

### RecordCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` |  | Makes the whole card one link, carried by the title. Nested controls keep their own clicks. |
| `onPress` | `(event: MouseEvent) => void` |  | Makes the whole card one button instead. Also called on link presses when href is set. |
| `selected` | `boolean` | `false` | The current or chosen record: stronger border and a wash. |
| `disabled` | `boolean` | `false` | Dims the card, removes its target and makes it inert. |
| `loading` | `boolean` | `false` | Draws a skeleton in the card's layout instead of its children. |
| `skeletonFields` | `number` | `4` | Field placeholders in the skeleton. |
| `skeletonLayout` | `"stacked" \| "rows"` | `"stacked"` | The field layout the skeleton stands in for, so the height holds. |
| `density` | `"compact" \| "standard"` | `"standard"` | Padding, gaps and title size. |
| `media` | `ReactNode` |  | Thumbnail slot: on top when vertical, at the leading edge when horizontal. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Grid tile or list row. |

### RecordCardHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The record's name and the card's target. Clamps at two lines. |
| `identifier` | `string` |  | The record key, set in mono. |
| `copyable` | `boolean` | `true` | Press the identifier to copy it. |
| `status` | `ReactNode` |  | A RecordCardStatus. |
| `actions` | `ReactNode` |  | Overflow trigger or icon buttons, raised above the card's target. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | Heading level of the title. |

### RecordCardStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The status word, always shown. |
| `tone` | `"neutral" \| "info" \| "success" \| "warning" \| "danger"` | `"neutral"` | Color, and the default glyph. |
| `shape` | `"ring" \| "half" \| "check" \| "triangle" \| "octagon" \| "dash"` |  | Overrides the tone's glyph. |

### RecordCardFields

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `layout` | `"stacked" \| "rows"` | `"stacked"` | Label over value in a grid, or label and value on one line with values sharing an edge. |
| `columns` | `1 \| 2 \| 3` | `2` | Columns of the stacked grid. |

### RecordCardField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | The field name. |
| `mono` | `boolean` | `false` | Monospace with tabular figures. |
| `tone` | `"neutral" \| "info" \| "success" \| "warning" \| "danger"` | `"neutral"` | Colors the value for meaning. |
| `emptyLabel` | `string` | `"—"` | Shown when there is no value. |

### RecordCardFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `assignee` | `{ name: string; initials?: string } \| null` |  | Who holds the record. null reads Unassigned. |
| `due` | `ReactNode` |  | The due date, already formatted. |
| `overdue` | `boolean` | `false` | Marks the date late with a glyph and the word. |
| `counts` | `{ icon?: ReactNode; value: number; label: string }[]` |  | Comment, attachment or task counts. |

### RecordCardAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Accessible name of a 24px icon button for the actions slot. |

## Behavior

- The title's link or button stretches over the card with one pseudo-element; the identifier, overflow and anything in actions sit above it and take their own clicks.
- Titles clamp at two lines; field values truncate on one line and keep the full string in a tooltip. An empty value draws a dash.
- The skeleton has the same rows and line heights as a loaded card, so nothing moves when the record arrives.
- Text under the stretched target cannot be drag-selected; the identifier is copyable for that reason.

## Motion

- Hover steps the border once in 150ms; nothing lifts.
- Copying the identifier swaps its glyph in a fixed 12px box and draws the tick in 200ms.
- A changed status label fades in with a 4px rise in 150ms. Reduced motion keeps the fades and drops the rise and the draw.

## Accessibility

- An article labelled by its title. The heading comes first in the source, so the tab order is title, identifier, actions.
- The focus ring is drawn on the whole card when its title target has keyboard focus.
- Status is a shape and a word as well as a color. Copy is announced in a polite live region. Disabled cards are inert; loading cards set aria-busy.
