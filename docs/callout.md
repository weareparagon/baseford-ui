# Callout

Inline note, tip, warning or danger block with details that unfold in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/callout
```

Source: [components/ui/callout.tsx](../components/ui/callout.tsx)

## Usage

```tsx
import { Callout, CalloutAction } from "@/components/ui/callout";

<Callout tone="tip" size="sm">
  Tag a step RII to require a second inspector’s stamp before the next step opens.
</Callout>

<Callout
  tone="warning"
  title="3 parts on this work order are out of date"
  action={<CalloutAction href="/work-orders/WO-2231/parts">Review parts</CalloutAction>}
  details={<ExpiredPartList />}
>
  The work order can’t be signed off until they are swapped for in-date stock.
</Callout>
```

## Props

### Callout

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"note" \| "info" \| "tip" \| "success" \| "warning" \| "danger"` | `"note"` | Sets the soft surface, hairline and icon. Note is neutral; the rest carry meaning. |
| `size` | `"sm" \| "md"` | `"md"` | sm is 12.5px with a 14px icon, for inside forms and dense panels. |
| `title` | `ReactNode` |  | The point, in the primary color. Optional for one-line tips. |
| `children` | `ReactNode` |  | The body. Wraps with pretty line breaks; never truncated. |
| `icon` | `ReactNode \| false` |  | Replace the tone's icon, or hide it. |
| `action` | `ReactNode` |  | One or two CalloutActions under the body. |
| `details` | `ReactNode` |  | Longer content behind a Show details toggle: the affected items, a log, the why. |
| `detailsLabel` | `string` | `"Show details"` | Toggle label while closed. |
| `hideDetailsLabel` | `string` | `"Hide details"` | Toggle label while open. |
| `detailsOpen` | `boolean` |  | Controlled details state. |
| `defaultDetailsOpen` | `boolean` | `false` | Uncontrolled initial details state. |
| `onDetailsOpenChange` | `(open: boolean) => void` |  | Called when the details open or close. |

### CalloutAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` |  | Renders a link; otherwise a button. |
| `children` | `ReactNode` |  | A verb and a noun: Review variables, Read the migration guide. |

## Behavior

- Closed details stay in the DOM as hidden-until-found, so the browser's find-in-page can search them and opens the callout on a match.
- Both toggle labels share one grid cell, so Show details and Hide details never change the toggle's width or nudge the action beside it.
- The action row wraps onto a second line on narrow widths rather than squeezing the labels.
- Static by design: it describes the page, it doesn't announce. Use Banner or Toast for something that just happened.

## Motion

- Details grow to their measured height over 240ms on the in-out quart curve; the content lifts 4px and fades in on the expo ease-out as the space opens.
- The chevron turns 180° on the same curve; the action arrow leans 2px forward on hover in 200ms.
- Reduced motion opens and closes the details instantly.

## Accessibility

- role=note with a visually hidden tone prefix (Warning:, Tip:, Important:), so meaning never rests on color or the icon.
- The toggle is a real button with aria-expanded; its accessible name follows the visible label.
- Toggle and action text sit at the secondary step or stronger on every tinted surface, in both themes.
