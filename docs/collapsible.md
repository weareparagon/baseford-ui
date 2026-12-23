# Collapsible

One section that folds away, plus a Show 3 more list that cascades in.

```bash
npx shadcn@latest add weareparagon/baseford-ui/collapsible
```

Source: [components/ui/collapsible.tsx](../components/ui/collapsible.tsx)

## Usage

```tsx
import { Collapsible, CollapsibleTrigger, CollapsiblePanel, CollapsibleList } from "@/components/ui/collapsible";

<Collapsible defaultOpen>
  <CollapsibleTrigger hint="7">Checks</CollapsibleTrigger>
  <CollapsiblePanel>…</CollapsiblePanel>
</Collapsible>

// The first three stay; the rest sit behind "Show 4 more".
<CollapsibleList limit={3}>
  {checks.map((c) => <CheckRow key={c.id} {...c} />)}
</CollapsibleList>
```

## Props

### Collapsible

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultOpen` | `boolean` | `false` | Open on first render. Uncontrolled. |
| `open` | `boolean` |  | Controlled open state. Pair with onOpenChange. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called when the trigger opens or closes the panel. |
| `disabled` | `boolean` | `false` | Ignore presses on the trigger. |

### CollapsibleTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The label. Truncates in a row, so pass short section names. |
| `variant` | `"row" \| "inline"` | `"row"` | A section header row, or a quiet text button. Both lead with the chevron. |
| `openLabel` | `ReactNode` |  | Label while open ("Show less"). Both labels share one box, so the button never changes width. |
| `hint` | `ReactNode` |  | Trailing text in a row trigger: a count or status. |

### CollapsiblePanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `contentClassName` | `string` |  | Classes for the inner box that fades in behind the height. |
| `hiddenUntilFound` | `boolean` | `false` | Keep the closed panel searchable with find-in-page; a match opens it. |
| `keepMounted` | `boolean` | `false` | Keep the closed panel in the DOM. |

### CollapsibleList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The rows. The first limit stay visible. |
| `limit` | `number` | `3` | Rows shown while collapsed. With this many or fewer, no button renders. |
| `moreLabel` | `(hidden: number) => ReactNode` | `Show {n} more` | Closed label, given how many rows are hidden. |
| `lessLabel` | `ReactNode` | `"Show less"` | Label while open. |
| `listClassName` | `string` |  | Classes for both groups of rows, so they read as one list. |
| `triggerClassName` | `string` |  | Classes for the Show more button. |

## Behavior

- CollapsibleList renders no button when nothing is hidden: a control that reveals nothing is a lie.
- The Show more button sits after the revealed rows, so the next thing under the pointer is the new content and the button that folds it away.
- Height is measured, then released to auto once open, so nested collapsibles and rows that grow never get clipped.
- Closing mid-open reverses from where it is; the label swap and chevron follow the same state, so nothing ends up out of step.

## Motion

- Height opens in 260ms on ease-out-quart and closes in 200ms; the content fades up 4px, 50ms behind it.
- Revealed rows cascade 20ms apart from a 6px lift, capped at the eighth row, and leave together in 140ms.
- The row chevron turns a quarter, the inline one turns over, both 240ms on ease-in-out-quart. The label rises out as the next arrives from below in 200ms.
- Reduced motion drops the height, the rotations, the travel and the cascade, keeping only the fades.

## Accessibility

- The trigger is a native button with aria-expanded and aria-controls; Enter and Space toggle it.
- The label not in use is set to visibility: hidden, so the button's name is only “Show 4 more” or only “Show less”, never both.
- The inline trigger draws at 32px and extends to 44px on touch without moving anything.
