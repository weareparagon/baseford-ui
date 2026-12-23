# Hover Card

Previews the record behind a reference, with a skeleton shaped like the answer.

```bash
npx shadcn@latest add weareparagon/baseford-ui/hover-card
```

Source: [components/ui/hover-card.tsx](../components/ui/hover-card.tsx)

## Usage

```tsx
import {
  HoverCard, HoverCardTrigger, HoverCardContent, HoverCardHeader,
  HoverCardStatus, HoverCardFacts, HoverCardFact, HoverCardActions, HoverCardAction,
} from "@/components/ui/hover-card";

<p>
  Pump removed under{" "}
  <HoverCard onOpenChange={(open) => open && load()}>
    <HoverCardTrigger href="/work-orders/48217">WO-48217</HoverCardTrigger>
    <HoverCardContent loading={!order}>
      <HoverCardHeader
        title={order?.title}
        id="WO-48217"
        status={<HoverCardStatus tone="warning">Awaiting parts</HoverCardStatus>}
      />
      <HoverCardFacts>
        <HoverCardFact label="Part" mono>{order?.part}</HoverCardFact>
        <HoverCardFact label="Due in">{order?.due}</HoverCardFact>
      </HoverCardFacts>
      <HoverCardActions>
        <HoverCardAction variant="secondary" href="/work-orders/48217">Open work order</HoverCardAction>
      </HoverCardActions>
    </HoverCardContent>
  </HoverCard>.
</p>
```

## Props

### HoverCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state, with onOpenChange. Or defaultOpen. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the card opens or closes. The place to start a fetch. |

### HoverCardTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` (required) | `string` |  | Where the reference goes. The card previews this destination. |
| `variant` | `"reference" \| "plain"` | `"reference"` | A dotted underline for running text, or no styling for a table cell or chip. |
| `delay` | `number` | `350` | Milliseconds the pointer must rest before the card opens. |
| `closeDelay` | `number` | `200` | Milliseconds before it closes, long enough to travel into the card. |

### HoverCardContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` | `boolean` | `false` | Shows the skeleton in place of the children. |
| `skeletonRows` | `number` | `3` | Fact rows the skeleton reserves. Match the real count so the height holds. |
| `skeletonActions` | `boolean` | `true` | Whether the skeleton reserves the action row. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Preferred side. Flips when there is no room. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Alignment along that side. |
| `sideOffset` | `number` | `8` | Gap to the trigger in px. |
| `container` | `HTMLElement \| RefObject` |  | Where the card is portaled. |

### HoverCardHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The entity's name. Wraps to two lines rather than truncating. |
| `id` | `ReactNode` |  | Its identifier, in mono. Truncates. |
| `media` | `ReactNode` |  | An icon or avatar in a 32px tile. |
| `status` | `ReactNode` |  | Shown at the far end, usually a HoverCardStatus. |

### HoverCardStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"neutral" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | Each tone has its own shape (ring, circle, triangle, square, diamond) beside the word. |

### HoverCardFacts / HoverCardFact

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | On a fact: the term on the left. |
| `mono` | `boolean` | `false` | On a fact: mono, tabular value for numbers and identifiers. |

### HoverCardActions / HoverCardAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"secondary" \| "ghost"` | `"ghost"` | On an action: bordered for the main one, bare for the other. |
| `href` | `string` |  | On an action: renders a link instead of a button. |

### HoverCardSkeleton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `number` | `3` | Used by the content while loading; exported for custom layouts. |
| `actions` | `boolean` | `true` | Reserve the action row. |

## Behavior

- Opens after the pointer rests for 350ms or the keyboard focuses the link, and stays open while the pointer is inside the card.
- On touch the first tap opens the card and the second follows the link; a tap elsewhere closes it.
- While loading, the skeleton uses the same paddings and line boxes as the real parts and shares a grid cell with them, so the card keeps its size when the data lands.
- Names wrap to two lines; identifiers and fact values truncate.
- The card is a preview: anything it shows or offers should also exist at the link's destination.

## Motion

- Grows from the trigger: scale 0.96 and a 4px drift over 180ms on the expo ease-out; leaves in 120ms.
- The skeleton fades out in 100ms as the content fades in and rises 3px over 160ms.
- Reduced motion drops scale and travel, keeps the fades, and stops the skeleton's pulse.

## Accessibility

- The trigger is a real link and remains the only accessible interface; the card is not announced or placed in the tab order, so reading is never interrupted.
- Escape closes the card. Focus never moves into it.
- Status pairs every tone with a distinct shape and a word, so it does not depend on color.
