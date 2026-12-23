# Inspector Panel

Detail panel that pushes the page aside, pins open and swaps records in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/inspector-panel
```

Source: [components/ui/inspector-panel.tsx](../components/ui/inspector-panel.tsx)

## Usage

```tsx
import {
  InspectorPanel, InspectorHeader, InspectorBody,
  InspectorSection, InspectorField, InspectorFooter,
} from "@/components/ui/inspector-panel";

// Last child of a relative flex row; the table takes the rest.
<div className="relative flex h-full overflow-hidden">
  <WorkOrderTable className="min-w-0 flex-1" onSelect={setOrder} />
  <InspectorPanel open={!!order} onOpenChange={(o) => !o && setOrder(null)} contentKey={order?.id}>
    <InspectorHeader>
      <h3>{order?.title}</h3>
    </InspectorHeader>
    <InspectorBody>
      <InspectorSection value="details" title="Details">
        <InspectorField label="Tail" mono>{order?.tail}</InspectorField>
        <InspectorField label="Assigned">{order?.tech}</InspectorField>
      </InspectorSection>
    </InspectorBody>
    <InspectorFooter>
      <Button>Open work order</Button>
    </InspectorFooter>
  </InspectorPanel>
</div>
```

## Props

### InspectorPanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. Pair with onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Open on first render when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called by Escape, the close button and the overlay's backdrop. |
| `pinned` | `boolean` |  | Controlled pin. A pinned, docked panel ignores Escape. |
| `defaultPinned` | `boolean` | `false` | Pinned on first render when uncontrolled. |
| `onPinnedChange` | `(pinned: boolean) => void` |  | Called by the pin button in the header. |
| `contentKey` | `string \| number` |  | Identity of the record shown. Changing it while open crossfades the content without closing. |
| `width` | `number` | `320` | Docked width in px. As an overlay it never covers the last 40px of the row. |
| `overlayBelow` | `number` | `560` | Container width, in px, under which the panel lies over the content as a modal sheet. |
| `storageKey` | `string` |  | localStorage key for the sections' open state. Omit to remember only until reload. |
| `finalFocus` | `RefObject<HTMLElement \| null>` |  | Where focus goes on close. Defaults to the element that opened it or last changed its content. |
| `aria-label` | `string` | `"Details"` | Names the panel as a landmark, and as a dialog when it is an overlay. |

### InspectorHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `showPinButton` | `boolean` | `true` | The pin toggle. Hidden automatically while the panel is an overlay. |
| `showCloseButton` | `boolean` | `true` | The close button at the end of the header. |
| `pinLabel` | `string` | `"Pin panel open"` | Accessible name while loose. |
| `unpinLabel` | `string` | `"Unpin panel"` | Accessible name while pinned. |
| `closeLabel` | `string` | `"Close panel"` | Accessible name of the close button. |

### InspectorBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The scrolling middle. Sections inside it are separated by hairlines. |

### InspectorSection

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The section's name in the panel's memory. The same value on the next record keeps the same open state. |
| `title` (required) | `ReactNode` |  | Heading text, also the disclosure button's name. |
| `meta` | `ReactNode` |  | Shown at the end of the heading row: a count or a status. |
| `defaultOpen` | `boolean` | `true` | Open the first time it is seen, before the person has chosen. |
| `collapsible` | `boolean` | `true` | Set false for a section that is always open and has no chevron. |

### InspectorField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | The term. Truncates; the value wraps. |
| `mono` | `boolean` | `false` | Mono, tabular value for IDs, part numbers, readings and times. |
| `layout` | `"inline" \| "stacked"` | `"inline"` | Label beside the value, or above it for long text. |
| `children` | `ReactNode` |  | The value. Empty shows a dash and reads as Not set. |

### InspectorFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Pinned under the body with a hairline above; holds the record's one or two actions. |

## Behavior

- The panel measures the row it sits in, not the viewport: under overlayBelow it stops pushing and becomes a modal sheet with a backdrop, so it behaves the same in a narrow pane as on a phone.
- Changing contentKey while open swaps the record in place; the panel never closes and reopens between rows.
- Section open state lives in the panel, keyed by each section's value, so folding Activity on one work order keeps it folded on the next; storageKey carries that across visits.
- The inside keeps its full width while the edge travels, so text never rewraps mid-animation; long titles wrap, field labels truncate and values break.
- A pinned panel ignores Escape; the close button always closes. Pinning is unavailable as an overlay, where Escape and the backdrop always dismiss.

## Motion

- Docked, the width opens over 220ms on the expo ease-out and closes in 150ms, pushing the content rather than covering it. As an overlay it slides in over 280ms on the drawer curve and leaves in 200ms.
- A record swap is a crossfade: the old content fades out in 80ms while the new fades in over 120ms after a 40ms hold. Sections fold their height in 180ms, 130ms shut, and the pin stands upright from 45 degrees in 200ms.
- Opens, closes and swaps that follow a key press land on the same frame. Reduced motion removes the width, slide and fold transitions and keeps nothing but the state change.

## Accessibility

- Docked it is a labelled complementary landmark and focus stays on the row, so arrow keys keep walking the list while the panel follows. As an overlay it becomes a modal dialog: focus moves in, Tab is held inside and the content beside it is inert.
- Escape closes it from anywhere in the row; on close, focus returns to the row that opened it or the last row picked while it was open.
- Sections are disclosure buttons with aria-expanded; fields are term and description pairs; the pin is a toggle button with aria-pressed and a name that says what pressing it will do.
