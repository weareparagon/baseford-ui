# Split View

Master–detail with a draggable divider that stacks and pushes on narrow containers.

```bash
npx shadcn@latest add weareparagon/baseford-ui/split-view
```

Source: [components/ui/split-view.tsx](../components/ui/split-view.tsx)

## Usage

```tsx
import {
  SplitView, SplitViewList, SplitViewItem,
  SplitViewDetail, SplitViewBack, SplitViewEmpty,
} from "@/components/ui/split-view";

<SplitView value={tag} onValueChange={setTag} onListWidthChange={saveWidth}>
  <SplitViewList aria-label="Assets">
    {assets.map((a) => (
      <SplitViewItem key={a.tag} value={a.tag}>{a.name}</SplitViewItem>
    ))}
  </SplitViewList>
  <SplitViewDetail
    aria-label="Asset record"
    empty={<SplitViewEmpty title="No asset selected" description="Pick an asset to see its record." />}
  >
    <header>
      <SplitViewBack>Assets</SplitViewBack>
    </header>
    <AssetRecord tag={tag} />
  </SplitViewDetail>
</SplitView>
```

## Props

### SplitView

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The selected record, or null for none. Controlled. |
| `defaultValue` | `string \| null` | `null` | Starting selection when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when a row is selected. |
| `detailOpen` | `boolean` |  | Stacked layout only: whether the detail is pushed in. Controlled. |
| `defaultDetailOpen` | `boolean` | `false` | Start on the detail when stacked. By default a narrow container starts on the list even with a selection. |
| `onDetailOpenChange` | `(open: boolean) => void` |  | Called on select (true) and on back (false). |
| `listWidth` | `number` |  | Width of the list in px. Controlled. |
| `defaultListWidth` | `number` | `280` | Starting width, and what double-click or Enter on the divider returns to. |
| `onListWidthChange` | `(width: number) => void` |  | Called when a drag is released or a key resizes the list, not on every pointer move. |
| `minListWidth` | `number` | `200` | The divider resists below this and springs back. |
| `maxListWidth` | `number` | `420` | Upper limit for the list. |
| `minDetailWidth` | `number` | `260` | The detail never gets narrower than this; it lowers the list's maximum in tight containers. |
| `stackBelow` | `number` | `520` | Container width, in px, under which the panes stack. |

### SplitViewList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `selectOnFocus` | `boolean` | `false` | Arrow keys select as they move. Ignored while stacked, where selecting navigates. |
| `resizeLabel` | `string` | `"Resize list"` | Accessible name of the divider rendered after the list. |
| `aria-label` | `string` |  | Names the list. |

### SplitViewItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The record this row selects. The selected row carries aria-current. |
| `disabled` | `boolean` | `false` | Skipped by the arrow keys and not selectable. |

### SplitViewDetail

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `empty` | `ReactNode` |  | Shown while value is null. Usually a SplitViewEmpty. |
| `aria-label` | `string` | `"Details"` | Names the region. Focus lands here when the detail is pushed in. |

### SplitViewBack

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | `"Back"` | The label, usually the list's name. Renders nothing while the panes sit side by side. |

### SplitViewEmpty

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | One line that says nothing is selected. |
| `description` | `ReactNode` |  | What to do about it. |
| `icon` | `ReactNode` |  | A 16px icon in a small tile above the title. |
| `children` | `ReactNode` |  | An optional action below the text. |

### useSplitView

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `returns` | `{ value, stacked, detailOpen, select, back }` |  | For rows and toolbars you build yourself inside a SplitView. |

## Behavior

- The layout follows the container's width, not the viewport: the same component stacks inside a narrow pane on a wide screen.
- Stacked, going back keeps the selection and the list stays mounted, so its scroll position and the marked row are exactly where they were; widening the container shows the record again.
- A drag writes the width straight to a CSS variable and commits once on release. Past a limit the divider gives up to 24px and springs back; the detail's minimum always wins over the list's maximum.
- With nothing selected the detail shows the empty slot; long row names truncate inside SplitViewItem, never the detail.

## Motion

- One marker (a wash with a signal bar) glides to the selected row on the snappy spring; for arrow keys and Enter it jumps.
- Stacked, the detail slides in from the right over 280ms on the drawer curve while the list drifts a quarter of its width the other way; back reverses it from wherever it is.
- Side by side, a new record fades in over 120ms as the old one leaves in 80ms. Keyboard selections, layout switches and reduced motion all land on the same frame, and the divider's spring-back becomes a jump.

## Accessibility

- The list has one tab stop; Up, Down, Home and End move between rows and Enter or Space selects. The selected row has aria-current.
- The divider is a focusable separator with aria-valuenow, min and max in px: Left and Right step 16px (64 with Shift), Home and End jump to the limits, Enter or double-click resets.
- Stacked, the hidden pane is inert. Selecting moves focus into the detail region; the back button or Escape returns to the list and puts focus back on the row.
